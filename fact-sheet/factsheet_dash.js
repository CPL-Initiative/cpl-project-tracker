/* Fact Sheet draft — sort and "Show all" for the colleges table (#fs-t8).
   Standalone, no dependencies. Print and Word show every row: hidden rows are
   un-hidden by factsheet_word.js, and a CSS belt reveals them on paper. */
(function () {
  'use strict';

  function text(el) { return (el && el.textContent || '').replace(/\s+/g, ' ').trim(); }

  function sortValue(cell) {
    if (!cell) return { k: 1, v: 0 };
    var raw = cell.getAttribute('data-sort');
    if (raw != null && raw !== '') {
      var n = Number(raw);
      if (!isNaN(n)) return { k: 0, v: n };
      return { k: 1, v: raw };
    }
    var t = text(cell);
    if (t === '<10' || t === '≤10') return { k: 0, v: 9 };
    var iso = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
    if (iso) return { k: 0, v: (+iso[3]) * 10000 + (+iso[1]) * 100 + (+iso[2]) };
    var cleaned = t.replace(/[$,]/g, '').replace(/[−–]/g, '-');
    var m = /-?\d+(?:\.\d+)?/.exec(cleaned);
    if (m) return { k: 0, v: parseFloat(m[0]) };
    return { k: 1, v: t };
  }

  function cmp(a, b, dir) {
    if (a.k !== b.k) return a.k - b.k;
    if (a.k === 0) return dir * (a.v - b.v);
    var s = String(a.v).localeCompare(String(b.v), 'en', { numeric: true, sensitivity: 'base' });
    return dir * s;
  }

  function applyPreview(table) {
    var cap = parseInt(table.getAttribute('data-preview') || '0', 10);
    var expanded = table.getAttribute('data-expanded') === '1';
    var rows = table.tBodies[0] ? table.tBodies[0].rows : [];
    for (var i = 0; i < rows.length; i++) {
      if (!expanded && cap && i >= cap) rows[i].setAttribute('hidden', '');
      else rows[i].removeAttribute('hidden');
    }
    var btn = table.parentNode && table.parentNode.querySelector('.fs-show-all');
    if (!btn) return;
    if (!cap || rows.length <= cap) { btn.hidden = true; return; }
    btn.hidden = false;
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    btn.textContent = expanded ? 'Show top ' + cap : 'Show all ' + rows.length + ' colleges';
  }

  function setAria(table, col, dir) {
    var ths = table.tHead ? table.tHead.querySelectorAll('th') : [];
    for (var i = 0; i < ths.length; i++) {
      var th = ths[i], on = i === col;
      th.setAttribute('aria-sort', on ? (dir === 1 ? 'ascending' : 'descending') : 'none');
      var btn = th.querySelector('button.fs-sort');
      var arrow = th.querySelector('.fs-sort-arrow');
      if (arrow) {
        arrow.hidden = !on;
        arrow.setAttribute('data-dir', on ? (dir === 1 ? 'up' : 'down') : '');
      }
      if (btn) {
        var name = btn.getAttribute('data-col') || text(btn).replace(/\s+$/, '');
        var next = !on ? 'descending' : (dir === 1 ? 'descending' : 'ascending');
        var now = on ? (dir === 1 ? 'ascending' : 'descending') : 'unsorted';
        btn.setAttribute('aria-label', 'Sort by ' + name + ', currently ' + now + '. Activate to sort ' + next + '.');
      }
    }
  }

  function keepScroll(fn) {
    var x = window.scrollX, y = window.scrollY;
    fn();
    var max = Math.max(0, document.documentElement.scrollHeight - (window.innerHeight || 0));
    window.scrollTo(x, Math.min(y, max));
  }

  function sortBy(table, col, dir) {
    var tbody = table.tBodies[0];
    if (!tbody) return;
    var rows = Array.prototype.slice.call(tbody.rows);
    rows.forEach(function (r, i) { if (r.getAttribute('data-i') == null) r.setAttribute('data-i', String(i)); });
    function kind(r) {
      var c = r.className || '';
      if (/\btotal\b/.test(c)) return 2;
      if (/\bfs-pin-last\b/.test(c)) return 1;
      return 0;
    }
    function byCol(a, b) {
      var d = cmp(sortValue(a.cells[col]), sortValue(b.cells[col]), dir);
      if (d) return d;
      return (+a.getAttribute('data-i')) - (+b.getAttribute('data-i'));
    }
    var body = [], pin = [], tot = [];
    rows.forEach(function (r) {
      var k = kind(r);
      if (k === 2) tot.push(r);
      else if (k === 1) pin.push(r);
      else body.push(r);
    });
    body.sort(byCol);
    // Pinned rows (combined mode; type tails) stay after the body, in their
    // original order, and the total stays last.
    var frag = document.createDocumentFragment();
    body.concat(pin).concat(tot).forEach(function (r) { frag.appendChild(r); });
    tbody.appendChild(frag);
    table.setAttribute('data-sort-col', String(col));
    table.setAttribute('data-sort-dir', String(dir));
    setAria(table, col, dir);
    applyPreview(table);
  }

  function wireTable(table) {
    var ths = table.tHead ? table.tHead.querySelectorAll('th') : [];
    for (var i = 0; i < ths.length; i++) (function (i, th) {
      var btn = th.querySelector('button.fs-sort');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var cur = parseInt(table.getAttribute('data-sort-col') || '-1', 10);
        var dir = parseInt(table.getAttribute('data-sort-dir') || '-1', 10);
        // First click on a column is descending; a second click flips to ascending.
        var next = (cur === i) ? -dir : -1;
        keepScroll(function () { sortBy(table, i, next); });
      });
    })(i, ths[i]);

    var btn = table.parentNode && table.parentNode.querySelector('.fs-show-all');
    if (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var open = table.getAttribute('data-expanded') === '1';
        keepScroll(function () {
          table.setAttribute('data-expanded', open ? '0' : '1');
          applyPreview(table);
        });
      });
    }

    var col = parseInt(table.getAttribute('data-sort-col') || '1', 10);
    var dir = parseInt(table.getAttribute('data-sort-dir') || '-1', 10);
    sortBy(table, col, dir);
  }

  function init() {
    var tables = document.querySelectorAll('table.fs-sortable');
    for (var i = 0; i < tables.length; i++) wireTable(tables[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.CPL_FACTSHEET_DASH = { sortBy: sortBy, applyPreview: applyPreview };
})();
