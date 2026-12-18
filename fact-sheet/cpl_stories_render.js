/* Fact Sheet — render 4 RANDOM "My CPL Story" cards into #cpl-stories-grid from
   window.CPL_STORIES (fact-sheet/cpl_stories.js, sourced from map.rccd.edu/
   cplstories/ by the runner-as-proxy tools/source_cpl_stories.mjs).

   Self-contained, READ-ONLY, escapes all text (the data is external, treat it as
   untrusted). Missing / empty data → the whole "More stories" block hides itself,
   so the section's intro + featured story + "See all ↗" link still render. */
(function () {
  'use strict';
  var PICK = 4;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function trunc(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s;
  }
  function pick(arr, n) {
    var a = arr.slice(), out = [];
    for (var i = 0; i < n && a.length; i++) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
    return out;
  }
  function safeImg(u) { u = String(u || ''); return /^https:\/\//.test(u) ? u : ''; }
  // The My CPL Stories manager's preview (UI spec v8, 2026-12-18, item 7) also hands over the story's own photo and
  // logo from this site: a path under library/my-cpl-story/ or the browser's blob: of an upload. Nothing else passes.
  function localImg(u) { u = String(u || ''); return /^library\/my-cpl-story\/[A-Za-z0-9_\/.-]+$/.test(u) || /^blob:https:\/\//.test(u) ? u : ''; }
  function num(v, d, lo, hi) { v = parseFloat(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  // A card's framing (the manager's dx/dy focal point, zoom and nudge; v8 items 7 and 10): the photo keeps the card's
  // size and moves inside it, over a soft blurred copy where a nudge or Show the whole photo leaves room.
  function photoStyle(f) {
    if (!f || typeof f !== 'object') return '';
    var x = num(f.x, 50, 0, 100), y = num(f.y, 50, 0, 100), z = num(f.z, 100, 100, 300) / 100, sx = num(f.sx, 0, -30, 40), sy = num(f.sy, 0, -40, 40);
    return 'object-position:' + x + '% ' + y + '%;' + (z > 1 ? 'transform:scale(' + z + ');transform-origin:' + x + '% ' + y + '%;' : '') +
      (sx || sy ? 'translate:' + sx + '% ' + sy + '%;' : '') + (f.fit ? 'object-fit:contain;' : '');
  }

  // A crop for the Fact Sheet card (Sam, 2026-12-18, r-stories-per-view-crop-sam-2026-12-18: "could we just use a
  // tradition crop method for each view?"): {x, y, w, h}, fractions of the photo, drawn to fill the card's 4 by 3 photo
  // box exactly (the manager locks the rectangle to that shape). A card without one keeps photoStyle() above.
  function cropOf(c) {
    if (!c || typeof c !== 'object') return null;
    var x = parseFloat(c.x), y = parseFloat(c.y), w = parseFloat(c.w), h = parseFloat(c.h);
    if (![x, y, w, h].every(isFinite) || w < 0.02 || h < 0.02 || x < 0 || y < 0 || x + w > 1.0001 || y + h > 1.0001) return null;
    return { x: x, y: y, w: w, h: h };
  }
  function cropStyle(c) {
    var r = function (n) { return Math.round(n * 10000) / 100; };
    return 'position:absolute;max-width:none;aspect-ratio:auto;object-fit:fill;width:' + r(1 / c.w) + '%;height:' + r(1 / c.h) + '%;left:' +
      r(-c.x / c.w) + '%;top:' + r(-c.y / c.h) + '%;';
  }

  function injectCss() {
    if (document.getElementById('cpl-stories-css')) return;
    var css = ''
      + '.cpl-stories-more{margin-top:20px;}'
      + '.cpl-stories-h{margin:0 0 10px;font-size:1.02rem;color:var(--ink);}'
      + '.cpl-stories-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;}'
      + '.cpl-story-card{display:flex;flex-direction:column;border:1px solid var(--border-strong);'
        + 'border-radius:10px;overflow:hidden;background:var(--surface);}'
      + '.cpl-story-photo{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;'
        + 'background:var(--surface-muted);}'
      + '.cpl-story-ph{position:relative;width:100%;aspect-ratio:4/3;overflow:hidden;background:var(--surface-muted);}'
      + '.cpl-story-ph .cpl-story-photo{position:relative;height:100%;}'
      + '.cpl-story-ph .cpl-story-back{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.15);filter:blur(18px) brightness(.8);}'
      + '.cpl-story-logo{display:block;max-height:36px;max-width:9rem;width:auto;height:auto;object-fit:contain;margin-top:2px;}'
      + '.cpl-story-body{padding:10px 12px 12px;display:flex;flex-direction:column;gap:6px;}'
      + '.cpl-story-name{font-weight:700;font-size:.95rem;color:var(--ink);}'
      + '.cpl-story-path{font-size:.76rem;color:var(--muted);font-style:italic;}'
      + '.cpl-story-quote{font-size:.84rem;line-height:1.42;color:var(--muted);}'
      + '.cpl-stories-all{margin:13px 0 0;font-size:.9rem;}'
      + '@media print{.cpl-stories-grid{grid-template-columns:repeat(2,1fr);}'
        + '.cpl-story-card{break-inside:avoid;}}';
    var st = document.createElement('style');
    st.id = 'cpl-stories-css';
    st.appendChild(document.createTextNode(css));
    document.head.appendChild(st);
  }

  function render() {
    var grid = document.getElementById('cpl-stories-grid');
    if (!grid) return;
    var data = window.CPL_STORIES;
    var stories = (data && Array.isArray(data.stories)) ? data.stories.filter(function (s) { return s && s.name; }) : [];
    var wrap = grid.closest ? grid.closest('.cpl-stories-more') : null;
    if (!stories.length) { if (wrap) wrap.style.display = 'none'; return; }
    if (wrap) wrap.style.display = '';
    injectCss();
    grid.innerHTML = '';
    pick(stories, PICK).forEach(function (s) {
      var card = document.createElement('div');
      card.className = 'cpl-story-card';
      var img = safeImg(s.img) || localImg(s.img), html = '', crop = cropOf(s.crop), st = crop ? cropStyle(crop) : photoStyle(s.frame),
        back = !crop && !!st && (/translate|contain/.test(st));
      var tag = img ? '<img class="cpl-story-photo" loading="lazy" referrerpolicy="no-referrer" '
        + 'alt="' + esc(s.name) + '" src="' + esc(img) + '"' + (st ? ' style="' + esc(st) + '"' : '') + ' onerror="this.style.display=\'none\'">' : '';
      if (img && st) html += '<div class="cpl-story-ph"' + (crop ? ' data-crop="' + [crop.x, crop.y, crop.w, crop.h].join(',') + '"' : '') + '>' + (back ? '<img class="cpl-story-back" src="' + esc(img) + '" alt="" aria-hidden="true">' : '') + tag + '</div>';
      else html += tag;
      html += '<div class="cpl-story-body"><div class="cpl-story-name">' + esc(s.name) + '</div>';
      // The units as plain text right before the pathway, never a chip (v8 item 11), when the card carries them.
      var units = String(s.units == null ? '' : s.units).trim();
      if (s.pathway || units) html += '<div class="cpl-story-path">' + esc(trunc((units ? units + ' units' + (s.pathway ? ' in ' : '') : '') + (s.pathway || ''), 80)) + '</div>';
      if (s.quote) html += '<div class="cpl-story-quote">“' + esc(trunc(s.quote, 160)) + '”</div>';
      var logo = safeImg(s.logo) || localImg(s.logo);
      if (logo) html += '<img class="cpl-story-logo" src="' + esc(logo) + '" alt="' + esc((s.college || 'College') + ' logo') + '" onerror="this.remove()">';
      html += '</div>';
      card.innerHTML = html;
      grid.appendChild(card);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();

  // Test/inspection surface.
  window.CPL_STORIES_RENDER = { render: render, _pick: pick, _esc: esc, _trunc: trunc, _safeImg: safeImg, _localImg: localImg, _photoStyle: photoStyle, _cropStyle: cropStyle };
})();
