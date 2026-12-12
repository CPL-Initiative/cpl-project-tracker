/*
 * The header row of a Library piece page (library/<slug>/), for the team (Sam, 2026-12-12: "all team library
 * materials should have a back to team library button and the cccco logo should be left aligned").
 *
 * Every piece carries the public header (CPLBrain public-header/apply.py writes it into the page) and loads
 * sierra/sidebar.js, which loads this script on a piece page, so no published page is edited.
 *
 *   - The logo sits on the page's own left edge: where the page sets its content gutter (--gutter-l and
 *     --gutter-r, as the public Library's pieces do), the header row drops its centered 1080px column and takes
 *     that gutter, so the logo lines up with the content's outer edge.
 *   - For the team, the header row leads with Back to Team Library, an underlined word that opens the Library tab
 *     (#library). The team is a reader whose browser holds the team phrase (cpl_team_pass, the Library tab's own
 *     key, on the same site); the public copy keeps its public header and shows no such link.
 *
 * Test: tests/library_piece_header.test.js.
 */
(function () {
  'use strict';
  if (window.CPL_PIECE_HEADER) return;
  window.CPL_PIECE_HEADER = true;

  var script = document.currentScript;
  var TEAM_KEY = 'cpl_team_pass';
  var LIBRARY = new URL('../#library', (script && script.src) || new URL('../../library/', location.href).href).href;

  var CSS = '.cplh-in.cplh-flush{max-width:none;padding-left:var(--gutter-l);padding-right:var(--gutter-r)}' +
    '.cplh-back{display:inline-flex;align-items:center;min-height:25px;min-width:25px;padding:0 2px;font-weight:600;' +
    'color:var(--cplh-link);text-decoration:underline;text-underline-offset:3px}' +
    '.cplh-back:focus-visible{outline:2px solid var(--cplh-link);outline-offset:2px}';

  function isTeam() {
    try { return !!window.localStorage.getItem(TEAM_KEY); } catch (e) { return false; }
  }
  // The page sets its own content gutter when one of its style blocks declares --gutter-l.
  function hasGutter() {
    return Array.prototype.some.call(document.querySelectorAll('style'), function (s) { return /--gutter-l\s*:/.test(s.textContent || ''); });
  }

  function run() {
    var row = document.querySelector('header.cplh .cplh-in');
    if (!row) return;
    var style = document.createElement('style');
    style.setAttribute('data-piece-header', '');
    style.textContent = CSS;
    document.head.appendChild(style);
    if (hasGutter()) row.classList.add('cplh-flush');
    if (!isTeam() || row.querySelector('.cplh-back')) return;
    var end = row.querySelector('.cplh-end');
    var a = document.createElement('a');
    a.className = 'cplh-back';
    a.href = LIBRARY;
    a.textContent = 'Back to Team Library';
    if (end) end.insertBefore(a, end.firstChild); else row.appendChild(a);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
