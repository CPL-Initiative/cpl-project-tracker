/*
 * The header row of a Library piece page (library/<slug>/): COBI's blue masthead, and for the team Back to Team Library
 * (Sam, 2026-12-12: "all team library materials should have a back to team library button").
 *
 * Every piece carries the public header (CPLBrain public-header/apply.py writes it into the page) and loads
 * sierra/sidebar.js, which loads this script on a piece page, so no published page is edited.
 *
 *   - The public header is COBI's blue masthead, with plain words in place of the logo (Sam, 2026-12-31: "I prefer the
 *     blue masthead background we are using for cobi front page rather than the white masthead with the CPL Initiative
 *     logo...just looks simpler and less distracting"; the look is public_band.css, cpl-band-mast). The logo's own link
 *     keeps its address and takes the words. Where the piece's own header is the next thing on the page, edge to edge,
 *     it runs up under the masthead as one blue; a page that leaves room there, or has no header of its own, keeps that
 *     room under a plain blue masthead. Paper shows the words in the page's own ink.
 *   - Its list is every public page's: the word reads Resource Links, and resource_links.js fills it, What is CPL? and
 *     Common terms first (Sam, 2026-12-31: "maybe the best place for it would be under 'Resource Links' like we have on
 *     the public funding page. ... don't you think we should include that on all cobi headers?"). A page whose markup
 *     loads that file itself is left as it is.
 *   - Its words sit on the page's own left edge: where the page sets its content gutter (--gutter-l and --gutter-r, as
 *     the public Library's pieces do), the header row drops its centered 1080px column and takes that gutter.
 *   - For the team, the header row leads with Back to Team Library, a blue word that opens the Library tab
 *     (#library). The team is a reader whose browser holds the team phrase (cpl_team_pass, the Library tab's own
 *     key, on the same site); the public copy keeps its public header and shows no such link.
 *   - The piece's own header stands on the College Collections blue, with its light and the seal (public_band.css; Sam,
 *     2026-12-27: "a new standard for all of our public views"). Every word, card and field stays where it was; only the
 *     ground and the colors of what stands on it change. A header whose markup already carries cpl-band is left alone,
 *     and paper keeps the light ground.
 *   - On every piece, with a header of its own or none, a clickable word is blue with no line at rest; the line returns
 *     under the pointer and at keyboard focus (Sam, 2026-12-27: "take off the underlines on the links and just rely on
 *     the blue to indicate clickable"). A chosen tab, sort or theme and an open menu keep their line: there it marks a
 *     state. A page whose markup carries cpl-band has the same rule in its own styles.
 *   - In the dark a clickable word is white (Sam, 2027-01-01: "on the dark mode, the blue font doesn't look good to me,
 *     better to have it white"). The light page and paper keep their blue, and so do edges, rings and boxes in the dark.
 *   - A piece's row of figures stands open, as on COBI's opening page: no box, border or shadow, two even columns on a
 *     phone. A figure that opens something still answers anywhere on it. Paper keeps the boxes.
 *
 * Tests: tests/library_piece_header.test.js, tests/public_band.test.js, tests/public_links_rest_plain.test.js,
 * tests/dark_words_white.test.js.
 */
(function () {
  'use strict';
  if (window.CPL_PIECE_HEADER) return;
  window.CPL_PIECE_HEADER = true;

  var script = document.currentScript;
  var TEAM_KEY = 'cpl_team_pass';
  var HERE = (script && script.src) || new URL('../../library/', location.href).href;
  var LIBRARY = new URL('../#library', HERE).href;
  var BAND = new URL('./public_band.css', HERE).href;
  var PIECE_HEAD = '.hero, main > header.top';
  var NAME = 'Credit for Prior Learning Initiative';
  // A clickable word at rest: not under the pointer, not at keyboard focus, and not marking a state. :not(#_) outranks a rule a page keys to an id.
  var SORTED = ':is([aria-sort="ascending"],[aria-sort="descending"])';
  var FIGS = ':root[data-piece-links] [role="list"]:has(> :is(.fact,.fig))', FIG = ':root[data-piece-links] [role="list"] > ';
  var PLAIN = ':root[data-piece-links]:not(#_) :is(a,button,summary):not(:hover,:focus-visible,[aria-pressed="true"],[aria-selected="true"],[aria-current],' +
    '.cplh-word[aria-expanded="true"],' + SORTED + ' *)';

  var CSS = '.cplh-in.cplh-flush{max-width:none;padding-left:var(--gutter-l);padding-right:var(--gutter-r)}' +
    '.cplh a.cplh-name{display:inline-flex;align-items:center;min-height:25px;color:var(--cplh-strong,var(--ink));font-size:1.0625rem;text-decoration:none}' +
    // Over the masthead's words, which stand at 50: a piece's Skip link opens on top of them.
    ':root :is(.skip,.skip-link):focus{z-index:60}' +
    '.cplh-back{display:inline-flex;align-items:center;min-height:25px;min-width:25px;padding:0 2px;font-weight:600;' +
    'color:var(--cplh-link);text-decoration:none;text-underline-offset:3px}' +
    '.cplh-back:is(:hover,:focus-visible){text-decoration-line:underline}' +
    '.cplh-back:focus-visible{outline:2px solid var(--cplh-link);outline-offset:2px}' +
    // The words on the band; a figure card or a field keeps its own ground and colors. data-piece-band marks a header this script dressed: a page
    // whose markup carries cpl-band (the Credential Catalog, My CPL Story) colors its own words, some of them on a white chip.
    '@media screen{.cpl-band[data-piece-band] :is(h1,p,label,.eyebrow,.note){color:var(--on-band)}' +
    '.cpl-band[data-piece-band] :is(.title-accent,.rule){background:var(--band-gold)}' +
    // A header with no ground of its own (header.top) reaches the page's edges and the masthead; its words do not move.
    'main > header.top[data-piece-band]{--pad:clamp(1.5rem,4vw,3rem);margin:calc(-1*var(--pad)) calc(50% - 50vw) -1rem;padding:var(--pad) calc(50vw - 50%) 1rem}' +
    'main > header.top[data-piece-band].cpl-band-below{margin-top:calc(-1*var(--pad) - var(--band-mast))}' +
    'body:has(> main > header.top[data-piece-band]){overflow-x:clip}}' +
    // Where a piece's small first line stands in the light's brightest corner, a 38 percent shade of the band behind it.
    '@media screen and (min-width:1181px){.hero[data-piece-band] .top > .eyebrow,header.hero[data-piece-band] > .eyebrow{--shade:color-mix(in srgb,var(--band) 38%,transparent);' +
    'justify-self:start;background:var(--shade);box-shadow:0 0 6px 5px var(--shade)}}' +
    // The clickable words of a piece. A figure that was dark over a line turns the page's link blue. The name of a column stays plain dark blue
    // (Sam, 2026-12-16: "I don't want the link look on the headers, just plain dark blue text"), and the one the table is sorted by keeps its line.
    // A link inside a sentence is a little bolder, drawn a hair closer so it takes the room it took (closer still in the program map's panel, set in
    // Source Sans, which widens more). On the blue header a link is bold already. Paper keeps its lines.
    '@media screen{' + PLAIN + ',' + PLAIN + ' *{text-decoration-line:none}' +
    ':root[data-piece-links] :is(.fact a,.fig b a){color:var(--link,var(--cobalt))}' +
    ':root[data-piece-links] :is(.fact a,.fig b a,.sortbtn){text-decoration-color:currentcolor}' +
    ':where(:root[data-piece-links]) :is(p,li,dd,figcaption,footer,li > span) > a:not(.where a,nav a,[data-piece-band] a){font-weight:600;letter-spacing:-.01em}' +
    ':root[data-piece-links] .bar-body a{letter-spacing:-.0125em}' +
    // The program map page draws the line under a word as its bottom border. At rest that border is clear, so nothing moves; it returns under the
    // pointer and at keyboard focus, and the word whose panel is open keeps it, bold.
    ':root[data-piece-links] :is(.chips > .chip:not(.cplchip,.dim,[aria-expanded="true"]),#barClose){color:var(--link,var(--cobalt));border-bottom-color:transparent}' +
    ':root[data-piece-links] :is(.chips > .chip:not(.cplchip,.dim),#barClose):is(:hover,:focus-visible){border-bottom-color:currentcolor}' +
    // Open figures. A .fact holds its number and its name in one line; a .fig holds the number alone, so its name below it takes the label's look and line.
    FIGS + '{gap:26px 34px;align-items:start}' +
    FIG + ':is(.fact,.fig){gap:5px;padding:0;background:none;border:0;border-radius:0;box-shadow:none}' +
    FIG + '.fig > b{font-size:clamp(1.9rem,2.6vw,2.6rem);line-height:1;font-variant-numeric:lining-nums}' +
    FIG + '.fig > span{color:var(--ink);font-weight:600;line-height:1.3}' +
    FIG + '.fig:has(a:is(:hover,:focus-visible)) > span{text-decoration:underline;text-underline-offset:3px}}' +
    '@media screen and (max-width:560px){' + FIGS + '{gap:20px;grid-template-columns:repeat(2,minmax(0,1fr))}}';

  // White words in the dark. The page's own sheet stays as it is: inside the page the roles its words take turn white, and the blue each had is kept,
  // under a name ending in -mark, for the few edges, rings and boxes drawn in it. The rules below that name a class each answer one page's own words.
  var DARK = ':root[data-theme="dark"]';
  CSS += '@media screen{:where(' + DARK + '){--link-mark:var(--link,var(--cobalt,var(--cplh-link)));--seal-mark:var(--seal-text);--chip-mark:var(--cpl-chip,var(--seal-text))}' +
    DARK + ' body{--link-text:#FFFFFF;--link:var(--link-text);--seal-text:var(--link-text);--cpl-chip:var(--link-text);--cplh-link:var(--link-text);' +
    '--sierra-bar-link:var(--link-text)}' +
    ':where(' + DARK + ') body a,' + DARK + ' :is(.tag.t1,.tabs [role="tab"]:not([aria-selected="true"]),:is(.bar-body,.assist-panel) a,.sw label,.bar > :is(a,button),.num),' +
    DARK + ' :is(.steps li,.glance li)::before{color:var(--link-text)}' +
    DARK + ' .cplh-panel :is(a,button):focus-visible{outline-color:var(--sierra-bar-focus,var(--link-mark))}' +
    DARK + ' .ask-go{border-color:var(--link-mark)}' + DARK + ' .colgrip:is(:hover,:focus-visible){border-right-color:var(--link-mark)}' +
    DARK + ' .cplchip:hover .ul{box-shadow:0 0 0 1px var(--chip-mark)}' + DARK + ' .bar:has(> .bar-body){border-top-color:var(--seal-mark)}' +
    DARK + ' .chips > .chip[aria-expanded="true"]:not(.cplchip){border-bottom-color:var(--seal-mark)}}';

  function isTeam() {
    try { return !!window.localStorage.getItem(TEAM_KEY); } catch (e) { return false; }
  }
  // The page sets its own content gutter when one of its style blocks declares --gutter-l.
  function hasGutter() {
    return Array.prototype.some.call(document.querySelectorAll('style'), function (s) { return /--gutter-l\s*:/.test(s.textContent || ''); });
  }

  // Whether the blue's stylesheet is in: a word of its class reads one of its colors.
  function inYet() {
    var word = document.createElement('i'), color;
    word.className = 'cpl-band';
    document.head.appendChild(word);
    color = getComputedStyle(word).getPropertyValue('--band-beam');
    document.head.removeChild(word);
    return !!color;
  }
  // The classes go on once it is in, so the white words and the blue under them arrive together. sidebar.js asks for it beside this script, and it may come first.
  function withBand(dress) {
    if (inYet()) { dress(); return; }
    var link = document.querySelector('link[rel="stylesheet"][href$="public_band.css"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = BAND;
      document.head.appendChild(link);
    }
    link.addEventListener('load', dress);
  }
  // The piece's own header is the next thing under the public one, as wide as it is (beside Ask Sierra's bar both are narrower than the window).
  function meets(header, head) {
    var a = header.getBoundingClientRect(), b = head.getBoundingClientRect();
    return Math.abs(b.top - a.bottom) < 1 && b.left < a.left + 1 && b.right > a.right - 1;
  }
  // Resource Links, and the list that file keeps for every page. Until it is in, or where it cannot load, the page's own copy of the links stands.
  function links(header) {
    var word = header.querySelector('[data-cplh-links]'), more;
    if (!word || window.CPL_LINKS || document.querySelector('script[src$="resource_links.js"]')) return;
    word.textContent = 'Resource Links';
    word.setAttribute('data-cplh-links', 'all');
    more = document.createElement('script');
    more.src = new URL('../resource_links.js', HERE).href;
    document.head.appendChild(more);
  }
  function dress(header, head) {
    var logo = header.querySelector('.cplh-logo');
    if (head) {
      head.setAttribute('data-piece-band', '');
      head.classList.add('cpl-band', 'cpl-band-words');
      if (meets(header, head)) head.classList.add('cpl-band-below');
    }
    if (logo) { logo.className = 'cplh-name'; logo.textContent = NAME; }
    links(header);
    header.classList.add('cpl-band-mast');
  }

  function run() {
    var header = document.querySelector('header.cplh');
    var row = header && header.querySelector('.cplh-in');
    if (!row) return;
    var style = document.createElement('style');
    style.setAttribute('data-piece-header', '');
    style.textContent = CSS;
    document.head.appendChild(style);
    var own = document.querySelector('.cpl-band');
    if (!own) document.documentElement.setAttribute('data-piece-links', '');
    withBand(function () { dress(header, own ? null : document.querySelector(PIECE_HEAD)); });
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
