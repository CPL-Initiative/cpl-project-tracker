// cpl_pathways_frame.js: what every CPL Pathways view shares (Sam, 2026-12-27, on the mock of the nine views: "looks
// beautiful! yes, matching the mock is good. I think we can take off the underlines on the links and just rely on the
// blue to indicate clickable. will make things look cleaner").
//
// Loaded by cpl_pathways.js with the two views that open the tab, cpl_pathways_front.js and cpl_pathways_guide.js. It
// draws nothing by itself. A view names itself with set(), hands over its page with seat(), and builds its page from the
// shared parts:
//   set(o)       the blue header: o.trail [[words, open], ...], the last being where the reader is, after where the visit
//                began when COBI's front tells it (COBI_FRONT.begun, Sam, 2026-12-31); o.title; o.lead,
//                words, or a list of words and figures, a figure being [words, open, name], the word that opens the rows it
//                counts; o.shape, "tall" (the front page, with a story beside the title), "small" (a view whose first box
//                lifts over the header's foot), "flat" (a title with the page below it) or "slim" (the trail alone, above a
//                view that draws its own title); o.views, View as Student or College shows; o.ask, Ask Sierra to guide
//                me shows; o.hero, the tall header's story; o.tools, a view's own controls beside its title.
//   seat(r, p)   puts the header and the page p in the root r, and takes away any other page.
//   say          what the visit holds, in memory alone: say.view ("student" or "college") and say.guided. Nothing here is
//                stored or sent.
//   change(what) set by the tab: called when View as ("view") or Sierra ("guide") is pressed.
//   word, next, box, card, strip, peak, face   the link, the filled next step, the white box, the card, Sierra's strip
//                beside a view, her name under the ridge, and the ridge in a circle.
//   seek(typed)  a search as a reader types it, read against a row's words.
//
// THE LINK RULE: CO blue with no underline at rest; weight 600 inside a sentence or on the header; the underline comes
// back on hover and on keyboard focus. The header is the public header standard, class cpl-band (library/public_band.css).
// Test: tests/cpl_pathways_front.test.js, tests/cpl_pathways_guide.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_FRAME) return;
  var TAB = "#tab-cpl-pathways", BAND = TAB + " .cplpf-band", IN = TAB + " .cplpf";
  var SANS = "\"Source Sans 3\", system-ui, sans-serif", SERIF = "\"Playfair Display\", Georgia, serif";
  /* The front page's header with the story's photo under the title: on a phone, and where a panel beside the page leaves
     the header as narrow. The story's words then stand beside the photo, so the shared header's fit to its curve is set aside. */
  var STACKED = [
    BAND + ".is-tall .cplpf-bar { position:relative; padding-top:12px; }",
    BAND + ".is-tall > .cplpf-head, " + BAND + " .shh { min-height:0; }",
    BAND + " .shh-photo { background:none; }",
    BAND + " .shh-slide::after { content:none; }",
    BAND + " .shh-slide { -webkit-mask:linear-gradient(to right, black 62%, transparent); mask:linear-gradient(to right, black 62%, transparent); }",
    BAND + ".is-tall .cplpf-head { grid-area:text; padding:14px 16px 18px; }",
    BAND + " .shh-sig { padding-left:4px; }",
    BAND + " .shh-sig.sh-hugging { width:42% !important; margin-right:0 !important; }",
    BAND + " .sh-hugging > .sh-hugf { display:none; }",
    BAND + " .sh-hugging > p + p { margin-top:0; }",
    BAND + " .cplpf-pause { right:auto; left:10px; }"
  ].join("\n");
  var CSS = [
    /* The header runs edge to edge under the tab's own gutter (cpl_pathways.js), and its words start where the page does. */
    TAB + " .main-container { --cplpf-side:clamp(16px, 2vw, 32px); min-height:calc(100vh - 5.5rem); }",
    TAB + " .main-container:has(.cplpw-list) { --cplpf-side:16px; padding-left:16px; padding-right:16px; }",   // the List's own gutter (commons_list.js), from the first paint
    BAND + " { position:relative; container:cplpfb / inline-size; margin:-2rem calc(-1 * var(--cplpf-side)) 0; color:var(--on-band, var(--white)); background-color:var(--band, var(--seal-blue)); font:16px/1.5 " + SANS + "; }",
    BAND + " .cplpf-bar { position:relative; z-index:2; display:flex; flex-wrap:wrap; gap:6px 24px; align-items:baseline; justify-content:space-between; padding:14px var(--cplpf-side) 0; }",
    BAND + " .cplpf-head { position:relative; z-index:2; padding:10px var(--cplpf-side) 74px; }",
    BAND + " .cplpf-title { margin:0 0 6px; font:700 clamp(2rem, 4vw, 2.9rem)/1.1 " + SERIF + "; color:inherit; overflow-wrap:anywhere; }",
    BAND + " .cplpf-title:focus { outline:none; }",
    BAND + " .cplpf-lead { margin:0; max-width:62ch; font:400 1.15rem/1.5 " + SANS + "; color:inherit; overflow-wrap:anywhere; }",
    BAND + " .cplpf-trail { list-style:none; display:flex; flex-wrap:wrap; gap:2px 8px; margin:0; font-size:.96rem; overflow-wrap:anywhere; }",
    BAND + " .cplpf-trail li + li::before { content:\"/\"; margin-right:8px; }",
    BAND + " .cplpf-trail [aria-current] { font-weight:600; }",
    BAND + " .cplpf-who { display:flex; flex-wrap:wrap; gap:4px 16px; align-items:baseline; margin:0; }",
    BAND + " .cplpf-as { display:inline-flex; gap:16px; align-items:baseline; }",
    BAND + " [hidden] { display:none; }",
    /* The light in the header's corner is brightest behind these words, so they sit on a wash of the header's own blue. */
    BAND + " .cplpf-trail, " + BAND + " .cplpf-who, " + BAND + " .cplpf-more { padding:1px 12px; margin-left:-12px; border-radius:999px; background:color-mix(in srgb, var(--band, var(--seal-blue)) 38%, transparent); }",
    BAND + " .cplpf-who > *, " + BAND + " .cplpf-as > *, " + BAND + " .cplpf-more > .cplpf-word { line-height:24px; }", BAND + " .cplpf-more { display:flex; gap:16px; align-items:baseline; }",
    /* Resource Links: the list hangs from the row its word stands in, over the page (Sam, 2026-12-31: "include that on all
       cobi headers"). It is as wide as the row lets it be, so it never leaves the screen. */
    BAND + " .cplpf-end { display:flex; flex-wrap:wrap; gap:6px 24px; align-items:baseline; }",
    BAND + ":has(.cplpf-list:not([hidden])) { z-index:30; }", BAND + " .cplpf-bar:has(.cplpf-list:not([hidden])) { z-index:5; }",
    BAND + " .cplpf-list { position:absolute; top:calc(100% + 8px); right:var(--cplpf-side); box-sizing:border-box; width:min(36rem, calc(100% - 2 * var(--cplpf-side))); max-height:70vh; overflow:auto; margin:0; padding:6px 20px; list-style:none; border:1px solid var(--border-strong); border-radius:12px; background:var(--surface-opaque); color:var(--text-body); }",
    BAND + " .cplpf-list li { padding:9px 0; }", BAND + " .cplpf-list li + li { border-top:1px solid var(--border-subtle); }",
    BAND + " .cplpf-list li > span { display:block; color:var(--text-muted); font-size:.96rem; line-height:1.4; }",
    BAND + " .cplpf-item { display:inline-block; min-height:24px; padding:0; border:0; background:none; font:600 1rem/1.5 " + SANS + "; color:var(--link-text); text-align:left; text-decoration:none; cursor:pointer; }",
    BAND + " .cplpf-item:is(:hover, :focus-visible) { text-decoration:underline; text-underline-offset:3px; }",
    BAND + " .cplpf-item:focus-visible { outline:3px solid var(--focus-ring); outline-offset:3px; border-radius:3px; }",
    BAND + " .cplpf-word, " + BAND + " .cplpf-word[aria-pressed=true] { color:inherit; font-weight:600; }",
    /* Both sides are white here, so the one that is on carries the bar the List's own Show row puts under its open word. */
    BAND + " .cplpf-word[aria-pressed=true] { font-weight:700; box-shadow:inset 0 -2px 0 currentColor; }",
    BAND + " .cplpf-lead .cplpf-word { min-width:0; }",
    BAND + " .cplpf-lead .cplpf-word.is-short { min-width:24px; padding:0 8px; margin:0 -8px; }",   // a figure of one or two digits is as wide as a finger's target, and stands no further from its sentence
    BAND + " :focus-visible { outline:3px solid var(--on-band, var(--white)); outline-offset:2px; border-radius:4px; }",
    BAND + ".is-flat .cplpf-head { padding-bottom:24px; }",
    /* A view's own controls, at the title's right and on the same wash as the words above them. */
    BAND + " .cplpf-head.has-tools { display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:0 32px; }",
    BAND + " .has-tools .cplpf-title, " + BAND + " .has-tools .cplpf-lead { grid-column:1; }",
    BAND + " .cplpf-tools { grid-column:2; grid-row:1 / span 2; align-self:end; display:grid; grid-template-columns:minmax(0, auto); justify-items:end; gap:8px; max-width:480px; }",
    /* A menu of names is as wide as the one it shows (--cplpf-name, its letters), and where that is wider than the room
       beside its label it takes the line below. */
    BAND + " .cplpf-tools label { display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; max-width:100%; font-weight:600; color:inherit; }",
    BAND + " .cplpf-tools select { width:max(250px, calc(var(--cplpf-name, 0) * .54em + 48px)); max-width:100%; text-overflow:ellipsis; min-height:40px; padding:7px 10px; font:600 1rem/1.4 " + SANS + "; color:var(--text-strong); background:var(--surface-opaque); border:1px solid var(--text-muted); border-radius:8px; }",
    BAND + " .cplpf-tools p:not([hidden]) { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:2px 18px; margin:0 -12px 0 0; padding:1px 12px; border-radius:14px; background:color-mix(in srgb, var(--band, var(--seal-blue)) 38%, transparent); }",
    "@container cplpfb (max-width:960px) { " + BAND + " .cplpf-head.has-tools { grid-template-columns:minmax(0, 1fr); } " + BAND + " .cplpf-tools { grid-column:1; grid-row:auto; justify-items:start; max-width:none; margin-top:12px; } " + BAND + " .cplpf-tools p:not([hidden]) { justify-content:flex-start; margin:0 0 0 -12px; } }",
    BAND + " .cplpf-askl { display:flex; align-items:center; gap:8px; width:fit-content; margin:0 0 8px; font-weight:600; } " + BAND + " .cplpf-askl .cplpf-face { width:28px; height:28px; } " + BAND + " .cplpf-askl svg { width:19px; }",
    BAND + " .cplpf-find button { min-height:48px; padding:8px 20px; border:1px solid var(--surface-opaque); border-radius:10px; font-weight:700; color:var(--seal-blue-text); background:var(--surface-opaque); }",
    BAND + " .cplpf-find { grid-column:1 / -1; display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:8px 12px; margin:16px 0 0; } " + BAND + " .cplpf-find .cplpf-askl { grid-column:1 / -1; margin:0; }",
    BAND + " .cplpf-find input { min-width:0; min-height:48px; box-sizing:border-box; padding:9px 14px; border:1px solid var(--text-muted); border-radius:8px; background:var(--surface-opaque); color:var(--text-strong); font:inherit; } " + BAND + " .cplpf-find input::placeholder { color:var(--text-muted); opacity:1; }",
    BAND + ".is-slim .cplpf-bar { padding-bottom:12px; padding-top:12px; }",
    BAND + ".is-small + * { position:relative; z-index:3; margin-top:-52px; }",
    BAND + ".is-tall + * { position:relative; z-index:3; margin-top:26px; }",
    BAND + ".is-flat + *, " + BAND + ".is-slim + * { margin-top:18px; }",
    /* The front page's header: the title and a story, in the shared story header (library/story_hero.js). */
    BAND + ".is-tall > .cplpf-head { box-sizing:border-box; min-height:clamp(440px, 33vw, 540px); }",   // the story's own height, held while it is read
    BAND + ".is-tall .cplpf-bar { position:absolute; left:0; top:0; z-index:4; padding-top:20px; }",
    BAND + ".is-tall:not(.has-start) .cplpf-way { display:none; }",
    BAND + " .cplpf-page { position:absolute; width:1px; height:1px; margin:-1px; padding:0; border:0; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }",
    BAND + ".is-tall .cplpf-who { margin-left:0; transform:translateX(-12px); }",
    BAND + ".is-tall .cplpf-head { padding:clamp(56px, 5vw, 72px) 24px 0 var(--cplpf-side); }",
    BAND + ".is-tall .cplpf-title { font-size:clamp(2.3rem, min(1.2rem + 3vw, 1.2rem + 3.73cqi), 3.9rem); line-height:1.02; }",
    BAND + ".is-tall.no-story .cplpf-head { min-height:0; padding-bottom:44px; }",
    BAND + " .shh { background:none; color:inherit; --title:var(--on-band, var(--white)); --heading:var(--on-band, var(--white)); --sig-mark:var(--band-gold, var(--mustard-on-dark)); --sig-glow:color-mix(in srgb, var(--band, var(--seal-blue)) 95%, transparent); --logo-plate:var(--on-band, var(--white)); --logo-pad:5px 9px; --photo-black:var(--lib-photo-fill-black); --photo-kevin:var(--lib-photo-fill-kevin); min-height:clamp(440px, 33vw, 540px); }",
    BAND + " .shh-sig { padding-left:var(--cplpf-side); }",
    BAND + " .shh-slide { opacity:0; transition:opacity 1.2s; }",
    BAND + " .shh-slide.on { opacity:1; }",
    BAND + " .cplpf-pause { position:absolute; z-index:4; right:16px; bottom:12px; min-height:26px; padding:2px 12px; border:0; border-radius:999px; font:400 .92rem/1.5 " + SANS + "; color:inherit; background:color-mix(in srgb, var(--band, var(--seal-blue)) 88%, transparent); text-decoration:none; text-underline-offset:3px; cursor:pointer; }",
    BAND + " .cplpf-pause:hover, " + BAND + " .cplpf-pause:focus-visible { text-decoration:underline; }",
    "@media (max-width:760px) {" + STACKED + "}",
    "@container cplpfb (max-width:640px) {" + STACKED + "}",
    "@container cplpfb (max-width:340px) { " + BAND + " .shh-mark { width:84px; } }",   // the smallest phone: clear of the college's logo
    "@media (prefers-reduced-motion:reduce) { " + BAND + " .shh-slide { transition:none; } }",
    /* The full story opens over the page, outside the tab, in the page's own roles (Light and Dark). */
    ".shm { --surface:var(--surface-opaque); --ink:var(--text-body); --title:var(--text-strong); --heading:var(--text-strong); --link:var(--link-text); --accent:var(--focus-ring); --line:var(--border); --sans:" + SANS + "; }",
    /* On paper the header is its words. */
    "@media print { " + BAND + " { margin:0; color:var(--text-strong); background:none; } " + BAND + " .cplpf-who, " + BAND + " .shh-photo, " + BAND + " .shh-sig, " + BAND + " .cplpf-pause { display:none !important; } " + BAND + " .cplpf-head, " + BAND + " .shh { min-height:0 !important; } }",

    /* The page's own parts. */
    IN + " { container:cplpf / inline-size; color:var(--text-body); font:16px/1.5 " + SANS + "; }",
    TAB + " .cplpf-word { display:inline-block; min-width:24px; min-height:24px; margin:0; padding:0; border:0; background:none; font:inherit; color:var(--link-text); text-align:left; text-decoration:none; text-underline-offset:3px; cursor:pointer; }",
    TAB + " .cplpf-word:hover, " + TAB + " .cplpf-word:focus-visible { text-decoration:underline; }",
    TAB + " p .cplpf-word { font-weight:600; }",
    TAB + " .cplpf-word[aria-pressed=true] { color:var(--text-strong); font-weight:700; text-decoration:none; }",
    TAB + " .cplpf-word[hidden], " + TAB + " .cplpf-go[hidden] { display:none; }",
    IN + " :focus-visible, " + TAB + " .cplpf-guide :focus-visible, " + TAB + " .cplpf-guide:focus-visible { outline:3px solid var(--focus-ring, var(--cobalt)); outline-offset:2px; border-radius:4px; }",
    TAB + " .cplpf-go { display:inline-block; min-height:46px; padding:12px 22px; border:0; border-radius:8px; background:var(--seal-blue); color:var(--on-seal-blue, var(--white)); font:700 1rem/1.35 " + SANS + "; text-align:center; cursor:pointer; }",
    TAB + " .cplpf-go:hover { background:var(--lib-primary-hover, var(--seal-blue)); }",
    /* A button beside the page's one filled button: the same size, outlined (Sam, 2026-12-28, See all N programs). */
    TAB + " .cplpf-go.second { padding:10px 20px; border:2px solid var(--cobalt); background:var(--surface-opaque); color:var(--link-text, var(--cobalt)); }",
    TAB + " .cplpf-go.second:hover { background:var(--surface-subtle); }",
    IN + " .cplpf-box { margin:20px 0 0; padding:22px clamp(16px, 2.4vw, 30px) 26px; background:var(--surface-opaque); border:1px solid var(--border); border-radius:14px; }",
    IN + " .cplpf-h2 { margin:0 0 4px; font:700 1.5rem/1.2 " + SANS + "; color:var(--text-strong); }",
    IN + " .cplpf-h3 { margin:24px 0 10px; font:700 1.02rem/1.5 " + SANS + "; color:var(--text-strong); }",
    IN + " .cplpf-big { margin:0; font-size:1.08rem; overflow-wrap:anywhere; }",
    IN + " .cplpf-quiet { margin:0 0 6px; font-size:.94rem; color:var(--text-muted); }",
    IN + " .cplpf-three { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:12px; }",
    IN + " .cplpf-card { padding:14px 16px; border:1px solid var(--border); border-radius:12px; }",
    IN + " .cplpf-card p { margin:2px 0 0; }",
    IN + " .cplpf-card .cplpf-word { font-weight:700; font-size:1.08rem; }",
    IN + " .cplpf-card .cplpf-fig, " + IN + " .cplpf-card .cplpf-word.cplpf-fig { font:700 2rem/1.15 " + SERIF + "; color:var(--seal-blue-text); }",
    IN + " .cplpf-card .cplpf-wait { display:block; font:400 1.08rem/1.5 " + SANS + "; color:var(--text-muted); }",
    IN + " label { display:block; font-weight:600; color:var(--text-strong); }",
    IN + " input, " + IN + " select { display:block; box-sizing:border-box; width:100%; min-width:0; min-height:46px; margin:5px 0 0; padding:11px 12px; font:inherit; font-weight:400; color:var(--text-strong); background:var(--surface-opaque); border:1px solid var(--text-muted); border-radius:8px; }",
    IN + " select { font-weight:600; }",
    /* Sierra: her ridge over her name, and her strip beside a view. */
    TAB + " .cplpf-peak { position:relative; display:inline-block; padding-top:.62em; font-family:Georgia, \"Times New Roman\", serif; font-weight:700; line-height:1; white-space:nowrap; }",
    TAB + " .cplpf-ridge { position:absolute; left:-4%; top:0; width:108%; height:.78em; overflow:visible; }",
    TAB + " .cplpf-guide { display:grid; grid-template-columns:44px minmax(0, 1fr) auto; gap:4px 14px; align-items:center; margin:0; padding:12px 18px; border:1px solid var(--cobalt-on-dark); border-radius:12px; background:color-mix(in srgb, var(--cobalt-on-dark) 18%, var(--surface-opaque)); color:var(--text-body); font:16px/1.5 " + SANS + "; }",
    TAB + " .cplpf-guide p { margin:0; }",
    TAB + " .cplpf-guide b { color:var(--text-strong); }",
    TAB + " .cplpf-face { display:grid; place-items:center; width:44px; height:44px; border-radius:50%; background:var(--seal-blue); color:var(--on-seal-blue, var(--white)); }",
    TAB + " .cplpf-point { position:absolute; left:0; top:0; z-index:4; width:36px; height:31px; pointer-events:none; transition:transform .75s cubic-bezier(.45, .05, .25, 1); } @media (prefers-reduced-motion: reduce) { " + TAB + " .cplpf-point { transition:none; } } " + TAB + " .cplpf-point svg { display:block; width:36px; height:31px; overflow:visible; }",
    TAB + " .cplpf-point path { fill:var(--map-crimson); stroke:var(--white); stroke-width:11; stroke-linejoin:round; paint-order:stroke; }",
    TAB + " .cplpf-face svg { width:30px; height:auto; overflow:visible; }",
    TAB + " .cplpf-gask { grid-column:2 / -1; display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:10px; margin:4px 0 0; }",
    TAB + " .cplpf-gask[hidden], " + TAB + " .cplpf-goffer[hidden] { display:none; }",
    TAB + " .cplpf-gask input { min-width:0; min-height:40px; box-sizing:border-box; padding:7px 12px; border:1px solid var(--text-muted); border-radius:8px; background:var(--surface-opaque); color:var(--text-strong); font:inherit; }",
    TAB + " .cplpf-gask input::placeholder { color:var(--text-muted); opacity:1; }",
    TAB + " .cplpf-goffer { grid-column:2 / -1; overflow-wrap:anywhere; }",
    "@media (max-width:900px) { " + TAB + " .cplpf-gask, " + TAB + " .cplpf-goffer { grid-column:1 / -1; } }",
    /* One column where the page is narrow, whatever the window: the side rail takes its share first. */
    "@container cplpf (max-width:760px) { " + IN + " .cplpf-three { grid-template-columns:minmax(0, 1fr); } }",
    "@media (max-width:900px) { " + IN + " .cplpf-go { width:100%; } }"
  ].join("\n");
  // Mount Whitney's ridge, the line over Sierra's name on her own page (sierra/index.html).
  var RIDGE = "M2 30 L12 25 21 17 29 9 35 4 40 1 43 6 46 4 49 9 52 7 55 11 59 15 63 19 66 22 70 18 73 20 76 15 79 13 82 16 85 20 90 24 97 27 105 29 118 30";

  function ensureCss() {
    if (!document.getElementById("cplpf-css")) {
      var st = document.createElement("style");
      st.id = "cplpf-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    // The public header standard, from its own file (scripts/build_public_band.js), so the header follows it.
    if (!document.getElementById("cplpf-band-css")) {
      var l = document.createElement("link"), T = window.CPL_TABS;
      l.id = "cplpf-band-css"; l.rel = "stylesheet";
      l.href = T && typeof T.assetUrl === "function" ? T.assetUrl("library/public_band.css") : "library/public_band.css";
      document.head.appendChild(l);
    }
  }
  function el(tag, cls, kids) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    (Array.isArray(kids) ? kids : kids == null ? [] : [kids]).forEach(function (k) {
      if (k != null) n.appendChild(typeof k === "object" ? k : document.createTextNode(String(k)));
    });
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  /* A title that joins its words with slashes may turn after one ("Alarms/Codes/ Circuits"). A browser left to itself
     breaks the last word in two. */
  function slashed(t) {
    var out = [];
    (String(t || "").match(/[^\/]+\/*|\/+/g) || []).forEach(function (x, i) { if (i) out.push(el("wbr")); out.push(x); });
    return out;
  }
  function press(cls, kids, fn) {
    var b = el("button", cls, kids);
    b.type = "button";
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function word(kids, fn) { return press("cplpf-word", kids, fn); }
  function next(kids, fn) { return press("cplpf-go", kids, fn); }
  function box(kids, cls) { return el("section", "cplpf-box" + (cls ? " " + cls : ""), kids); }
  function card(kids) { return el("li", "cplpf-card", kids); }
  function ridge(cls) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 120 34"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    if (cls) s.setAttribute("class", cls);
    p.setAttribute("d", RIDGE); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "5"); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("stroke-linecap", "round");
    s.appendChild(p);
    return s;
  }
  function peak() { return el("span", "cplpf-peak", ["Sierra", ridge("cplpf-ridge")]); }
  function face() { var f = el("span", "cplpf-face", [ridge()]); f.setAttribute("aria-hidden", "true"); return f; }

  // chosen: a side was pressed, or an address named one; until then the front page asks. A partner reads the college's
  // pages with a front page of its own, so say.view stays one of two and say.partner tells them apart (Sam, 2026-12-31).
  // picked: a college's own reader has picked one in this visit, on any page (pick), so the pointer does not ask again.
  var say = { view: "student", guided: true, chosen: false, partner: false, picked: false };
  var F = { say: say, change: null };
  function changed(what) { if (typeof F.change === "function") F.change(what); }

  var P = null, now = null;
  function parts() {
    if (P) return P;
    P = {};
    P.trail = el("ol", "cplpf-trail");
    P.way = el("nav", "cplpf-way", [P.trail]);
    P.way.setAttribute("aria-label", "The way here");
    P.ask = word(["Ask ", peak()], function () { guided(true); });
    P.student = word("Student", function () { view("student"); });
    P.college = word("College", function () { view("college"); });
    P.partner = word("Partner", function () { view("partner"); });
    var lab = el("span", null, "View as");
    lab.id = "cplpf-as";
    P.as = el("span", "cplpf-as", [lab, P.student, P.college, P.partner]);
    P.as.setAttribute("role", "group"); P.as.setAttribute("aria-labelledby", "cplpf-as");
    P.who = el("div", "cplpf-who", [P.ask, P.as]);
    P.links = word("Resource Links", function () { links(P.list.hidden); });
    P.links.setAttribute("aria-expanded", "false"); P.links.setAttribute("aria-controls", "cplpf-links");
    P.list = el("ul", "cplpf-list"); P.list.id = "cplpf-links"; P.list.hidden = true;
    P.tour = el("a", "cplpf-word", "Tour"); P.tour.href = "library/cpl-pathways-tour/";   // how CPL Pathways, the college pages and Credit for Being You come together
    P.more = el("div", "cplpf-more", [P.tour, P.links, P.list]);
    P.more.addEventListener("keydown", function (e) { if (e.key === "Escape" && !P.list.hidden) { e.stopPropagation(); links(false); P.links.focus(); } });
    document.addEventListener("click", function (e) {   // a press elsewhere closes it; one in the window it opened does not
      if (!P.list.hidden && !P.more.contains(e.target) && !(e.target.closest && e.target.closest("dialog"))) links(false);
    });
    P.bar = el("div", "cplpf-bar", [P.way, el("div", "cplpf-end", [P.who, P.more])]);
    P.title = el("h2", "cplpf-title"); P.title.tabIndex = -1;
    P.lead = el("p", "cplpf-lead");
    P.tools = null; P.door = null;
    P.head = el("div", "cplpf-head", [P.title, P.lead]);
    P.page = el("h1", "cplpf-page"); P.page.hidden = true;
    P.band = el("div", "cplpf-band cpl-band", [P.page, P.bar, P.head]);
    P.hero = null;
    return P;
  }
  /* What is CPL?, the common terms and the public header's list, from the one file every header reads (resource_links.js),
     asked for when the word is first pressed. */
  function links(on) {
    var L = window.CPL_LINKS, T = window.CPL_TABS || {};
    P.links.setAttribute("aria-expanded", on ? "true" : "false"); P.list.hidden = !on;
    if (!on || P.list.querySelector(".cplpf-item")) return;
    if (L) P.list.innerHTML = L.list("cplpf-item");
    else if (T.loadScript && !P.list.asked) { P.list.asked = true; T.loadScript("resource_links.js", "CPL_LINKS", function () { links(!P.list.hidden); }); }
    else P.list.textContent = "The list did not load. Reload to try again.";
  }
  function pick() { if (say.view === "college" && !say.partner) say.picked = true; }
  function guided(on) { say.guided = on; paint(); changed("guide"); }
  function view(v) {
    var partner = v === "partner", side = partner ? "college" : v;
    if (say.chosen && say.view === side && say.partner === partner) return;
    say.view = side; say.partner = partner; say.chosen = true;
    paint();
    changed("view");
  }
  function paint() {
    var p = parts();
    p.ask.hidden = !(now && now.ask) || say.guided || p.head.classList.contains("has-find");   // the bar asks her
    p.as.hidden = !(now && now.views) || !!(now.door && !say.chosen);   // the front page's own question comes first
    p.who.hidden = p.ask.hidden && p.as.hidden;
    p.student.setAttribute("aria-pressed", say.view === "student" ? "true" : "false");
    p.college.setAttribute("aria-pressed", say.view === "college" && !say.partner ? "true" : "false");
    p.partner.setAttribute("aria-pressed", say.partner ? "true" : "false");
  }
  // The story stands in the header, and the title moves into it; every other header takes the title back.
  function seatHero(hero) {
    var p = parts(), held = document.activeElement === p.title;
    if (p.hero === hero) return;
    if (p.hero) { p.band.appendChild(p.head); p.band.removeChild(p.hero); }
    p.hero = hero || null;
    if (hero) {
      var t = hero.querySelector(".shh-text") || hero;
      p.band.appendChild(hero);
      t.insertBefore(p.head, t.firstChild);
    }
    if (held) p.title.focus({ preventScroll: true });
  }
  function set(o) {
    var p = parts(), was = now;
    ensureCss();
    now = o;
    // Inside COBI, whose own header is off this page, the way here begins with COBI and the view the reader came from.
    var from = window.COBI_FRONT && window.COBI_FRONT.begun ? window.COBI_FRONT.begun() : [];
    var words = from.concat(o.trail).map(function (t) { return t[0]; }), same = was && was.said === words.join("\n");
    now.said = words.join("\n");
    // The same way here keeps its words on the page, so a redraw never takes one from under a finger or the keyboard.
    if (!same) {
      clear(p.trail);
      words.forEach(function (t, i) {
        var last = i === words.length - 1, start = i < from.length;
        var at = last ? el("span", null, t) : start ? el("a", "cplpf-word", t) : word(t, function () { now.trail[i - from.length][1](); });
        if (start) at.href = from[i][1];
        if (last) at.setAttribute("aria-current", "page");
        p.trail.appendChild(el("li", null, [at]));
      });
    }
    // The standard's shade lies under a line of words that crosses the light on the header's floor; a story stands on the light itself.
    var tall = o.shape === "tall";
    p.band.className = "cplpf-band cpl-band " + (tall ? "" : "cpl-band-words ") + "is-" + o.shape + (tall && o.hero === false ? " no-story" : "") + (from.length ? " has-start" : "") + (o.door ? " has-door" : "");
    // COBI's header held the page's first heading. With it off the page, a reader who listens hears the view's name there.
    p.page.hidden = !from.length;
    if (from.length) p.page.textContent = o.title === "CPL Pathways" ? "Credit for Prior Learning Initiative" : "CPL Pathways";
    seatHero(o.shape === "tall" ? o.hero || null : null);
    // A page's own prompts stand on the blue, under its title and its story.
    if (p.door !== (o.door || null)) { if (p.door) p.band.removeChild(p.door); p.door = o.door || null; }
    if (p.door && p.band.lastChild !== p.door) p.band.appendChild(p.door);
    p.head.hidden = !o.title;
    if (p.title.textContent !== (o.title || "")) p.title.textContent = o.title || "";
    paintLead([].concat(o.lead || []));
    // The same controls stay where they are, so the one in use keeps the keyboard.
    if (p.tools !== (o.tools || null)) {
      if (p.tools) p.head.removeChild(p.tools);
      p.tools = o.tools || null;
      if (p.tools) { p.tools.className = "cplpf-tools"; p.head.appendChild(p.tools); }
      p.head.classList.toggle("has-tools", !!p.tools);
    }
    paint();
  }
  // A reader who comes back from another view of COBI finds that view on the way here, before anything else is drawn.
  if (window.addEventListener) window.addEventListener("cpl-tab-activated", function () { if (now && window.COBI_FRONT && parts().band.isConnected) set(now); });
  // A figure already on the page keeps its word under a finger or the keyboard, and opens what the newest lead opens.
  function paintLead(lead) {
    var p = parts(), said = JSON.stringify(lead.map(function (x) { return typeof x === "string" ? x : [x[0], x[2] || ""]; }));
    now.lead = lead;
    p.lead.hidden = !lead.length;
    if (p.leadSaid === said) return;
    p.leadSaid = said;
    clear(p.lead);
    lead.forEach(function (x, i) {
      if (typeof x === "string") { p.lead.appendChild(document.createTextNode(x)); return; }
      var b = word(x[0], function () { now.lead[i][1](); });
      if (x[2]) b.setAttribute("aria-label", x[2]);
      if (x[0].length < 3) b.className += " is-short";
      p.lead.appendChild(b);
    });
  }
  function seat(root, page) {
    var p = parts();
    if (p.band.parentNode !== root) { clear(root); root.appendChild(p.band); }
    var n = p.band.nextSibling;
    while (n) { var after = n.nextSibling; if (n !== page) root.removeChild(n); n = after; }
    if (page.parentNode !== root) root.appendChild(page);
  }
  // Where a view just opened starts: at the top of the page, with its title in the keyboard's and a screen reader's
  // hands; or, with there, at the part of the page focusOn is.
  function arriveAt(focusOn, there) {
    var at = focusOn || (P && !P.head.hidden ? P.title : null);
    if (at && at.focus) at.focus({ preventScroll: true });
    if (typeof window.scrollTo !== "function") return;
    try { window.scrollTo(0, there ? Math.max(0, at.getBoundingClientRect().top + window.pageYOffset - 16) : 0); } catch (e) { /* a page with no layout */ }
  }
  /* One bar in the header of every view, the front page's own (Sam, 2027-01-01: "one search/question/anything bar and sierra
     handles the navigation and response"). o.ask(text, from) takes what was typed, and false from it leaves the words where
     they stand; o.narrow(text) hears each letter, for a page that holds a list; o.hint is the box's example. bar() with
     nothing takes it out. o.value is what the page's list holds now: the box shows it, and a page with no list empties it, so
     the words leave with the list they narrowed. What is being typed is never touched. */
  function bar(o) {
    if (!P) return null;
    var b = P.find;
    if (!o) {
      if (b && b.parentNode) { b.parentNode.removeChild(b); b.querySelector("input").value = ""; }
      if (P.head.classList.contains("has-find")) { P.head.classList.remove("has-find"); paint(); }
      return null;
    }
    if (!b) {
      var field = el("input"), go = el("button", "cplpf-go", "Search");
      b = P.find = el("form", "cplpf-find", [el("p", "cplpf-askl", [face(), el("span", null, "Search or ask Sierra")]), field, go]);
      b.setAttribute("role", "search"); b.setAttribute("aria-label", "Search or ask Sierra"); b.tabIndex = -1;   // where the keyboard lands once her line is hidden, with no phone keyboard opening
      field.type = "text"; field.autocomplete = "off"; field.maxLength = 300; field.setAttribute("aria-label", "Search or ask Sierra");
      go.type = "submit";
      field.addEventListener("input", function () { if (b.narrow) b.narrow(field.value); });
      b.addEventListener("submit", function (e) {
        e.preventDefault();
        var text = field.value.trim();
        if (!text) { field.focus(); return; }
        if (!b.ask || b.ask(text, field) !== false) field.value = "";
      });
    }
    b.ask = o.ask || null; b.narrow = o.narrow || null;
    var box = b.querySelector("input"), listed = typeof o.value === "string";
    box.placeholder = o.hint || "A certificate, a program, a college or a question";
    if (listed ? box !== document.activeElement : b.listed) box.value = listed ? o.value : "";
    b.listed = listed;
    if (b.parentNode !== P.head) P.head.appendChild(b);
    if (!P.head.classList.contains("has-find")) { P.head.classList.add("has-find"); paint(); }
    return b;
  }
  /* Sierra beside a view, at every step (Sam, 2026-12-29: "You can always ask Sierra for help along the way ... allow the
     user to add a note or questions for Sierra at each step"): a field to ask her, Hide, and a line only where it changes
     what a reader does next; with none, the bold words name the field. Given the strip already on the page, it changes that
     one's words and leaves what is being typed alone.
     o.ask(text, from) takes the question. o.offer, { said, label, go }, says the last sentence back with the one step it
     opens; none, and that line goes. */
  function strip(line, s, o) {
    o = o || {};
    if (!s) {
      s = el("section", "cplpf-guide", [face(), el("p", "cplpf-gline", [el("b"), " "]), word("Hide", function () { guided(false); }), el("p", "cplpf-goffer")]);
      s.querySelector(".cplpf-word").setAttribute("aria-label", "Hide Sierra");
      s.setAttribute("aria-label", "Sierra, your guide");
      s.tabIndex = -1;
    }
    var who = s.querySelector("b"), said = s.querySelector("p").lastChild, offer = s.querySelector(".cplpf-goffer"), key = o.offer ? o.offer.said + "|" + (o.offer.answer || "") + o.offer.label : "";
    if (said.nodeValue !== " " + line || !who.firstChild) { who.textContent = "Sierra."; said.nodeValue = " " + line; }
    if (offer.key !== key) {
      offer.key = key; offer.textContent = "";
      if (o.offer) offer.appendChild(document.createTextNode(o.offer.answer ? o.offer.answer + " " : "You said: \u201C" + o.offer.said + "\u201D "));
      if (o.offer) offer.appendChild(word(o.offer.label, function () { s.offered(); }));
    }
    offer.hidden = !o.offer; s.offered = o.offer ? o.offer.go : null;
    return s;
  }

  /* ── A search, by the start of a word or by the work a word names ──
     "iron" finds Ironworkers and never Environmental; "ironworker" finds Ironworking, "medical assistant" finds Medical
     Assisting, "dental hygienist" finds Dental Hygiene. seek(typed) hands back finds(row) and kept(row), the typed words
     a row carries. A row is { words: its title's words, whole: words that count only in full (its award, its college,
     its control number) }. Every word typed must be in the row; a small word ("I want to be a welder") asks nothing. */
  var SMALL = /^(a|an|and|at|be|become|becoming|for|how|i|in|my|of|or|programs?|s|the|to|want|with)$/;
  var KIN = [[/^nurs(es?|ing)$/, "nurs"], [/^techn(icians?|ologists?|ology|ologies|ical)$/, "techn"],
    [/^apprentice(s|ships?)?$/, "apprentic"], [/^theat(er|re)s?$/, "theat"]];
  // The person who does the work, and the work: hygienist and hygiene, supervisor and supervision, florist and floral.
  var PERSON = /^(.{3,}?)(ers?|ors?|ists?|ians?|ants?)$/;
  var WORK = ["ings", "ing", "ions", "ion", "ements", "ement", "ism", "ics", "ity", "al", "e", "y", "s"];
  var PLAIN = /^(careers?|engineers?|labor|officers?|physicians?|specialists?)$/;   // no work inside the word: engineer is not engine
  var NOT_BY = Object.assign(Object.create(null), { nurse: /^nurser/, labor: /^laborat/ });   // a start that names another thing: nurse, nursery
  var known = Object.create(null), pairs = Object.create(null);   // no word is known before it is read: a plain object answers to "constructor"
  function fold(t) {
    t = String(t == null ? "" : t);
    return (t.normalize ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : t).toLowerCase().replace(/['\u2019]/g, "");
  }
  function wordsOf(t) { return fold(t).match(/[a-z0-9+#]+/g) || []; }
  function roots(w) {
    if (known[w]) return known[w];
    var r = { kin: "", who: "", all: {} };
    KIN.forEach(function (k) { if (k[0].test(w)) r.kin = k[1]; });
    var m = !PLAIN.test(w) && PERSON.exec(w);
    if (m) r.who = m[1];
    [w, r.who].forEach(function (x) { if (x) r.all[x] = true; });
    WORK.forEach(function (e) { if (w.length - e.length > 2 && w.slice(-e.length) === e) r.all[w.slice(0, -e.length)] = true; });
    if (/try$/.test(w)) r.all[w.slice(0, -2)] = true;   // carpentry, dentistry
    return (known[w] = r);
  }
  function named(typed, word) {
    var k = typed + "|" + word;
    if (pairs[k] === undefined) pairs[k] = (word.indexOf(typed) === 0 && !(NOT_BY[typed] && NOT_BY[typed].test(word))) || sameWork(typed, word);
    return pairs[k];
  }
  function sameWork(typed, word) {
    var a = roots(typed), b = roots(word);
    return !!a.kin && a.kin === b.kin || !!a.who && b.all[a.who] === true || !!b.who && a.all[b.who] === true;
  }
  // A word of a sentence is written out, so it is met in full, in the plural or by its work: aid is not Aide, nor pay Payroll.
  function inFull(typed, word) { return typed === word || typed + "s" === word || typed === word + "s" || sameWork(typed, word); }
  /* The short names people type for what a title writes out (Sam, 2026-12-29: "can i get credit for my emt for a paramedic
     program"; the credential is titled Emergency Medical Technician at 37 colleges, and EMT found none of them). One is met
     where a title holds every word of one of its long names. */
  var SHORT = { emt: ["emergency medical technician"], aemt: ["advanced emergency medical technician"], cna: ["nursing assistant", "nurse assistant"], lvn: ["vocational nursing", "vocational nurse", "practical nursing"],
    rn: ["registered nursing", "registered nurse"], hha: ["home health aide"], rda: ["registered dental assistant", "registered dental assisting"], cpr: ["cardiopulmonary resuscitation"], cdl: ["commercial driver"],
    post: ["peace officer"], hvac: ["heating ventilation", "air conditioning"], ece: ["early childhood education"],
    auto: ["automotive"], math: ["mathematics"], bio: ["biology"], psych: ["psychology"], econ: ["economics"], cosmo: ["cosmetology"], admin: ["administration"], photo: ["photography"] };
  function longName(w, row) {
    return Object.prototype.hasOwnProperty.call(SHORT, w) && SHORT[w].some(function (l) { return l.split(" ").every(function (x) { return row.words.indexOf(x) >= 0; }); });
  }
  function seek(typed, full) {
    var said = String(typed || "").split(/\s+/).filter(Boolean);
    var asks = said.map(function (t) { return wordsOf(t).filter(function (w) { return !SMALL.test(w); }); });
    var any = asks.some(function (a) { return a.length; });
    function has(w, row) { return row.whole.indexOf(w) >= 0 || row.words.some(function (x) { return full ? inFull(w, x) : named(w, x); }) || longName(w, row); }
    function kept(row) {
      return any ? said.filter(function (t, i) { return asks[i].every(function (w) { return has(w, row); }); }) : [];
    }
    return { any: any, kept: kept, finds: function (row) { return any && kept(row).length === said.length; } };
  }

  F.seek = seek; F.wordsOf = wordsOf; F.sameWork = named;
  /* The MAP pointer shows the next step (Sam, 2027-01-01: "should we have our little crimson map directional pointer friend
     playfully prompt for it? and anywhere else user needs to take a next step?"). One on a page at a time, always beside
     words that say the same. It appears by the last choice and glides past each of them to the words, in one sweep with no
     hop (his words on the first version: "it hops pretty quickly...maybe smooth it out a bit"): under five seconds of
     motion, and none for a reader who asked for less. A choice under the mouse or the keyboard draws it near, and it leaves
     once the step is taken.
     point(host, seat, choices): host holds it, seat is the words it rests by. point() sends it away. A list for a seat says
     its words inside itself, so it rests there, after the line the list shows. */
  var PT = null;
  function reach(list, wide) {   // where that line ends; the list's own arrow keeps the last of its width
    var c = window.getComputedStyle(list), pen = window.CanvasRenderingContext2D ? document.createElement("canvas").getContext("2d") : null, line = list.options[list.selectedIndex];
    if (!pen || !line) return wide / 2;
    pen.font = [c.fontStyle, c.fontWeight, c.fontSize, c.fontFamily].join(" ");
    return Math.min((parseFloat(c.paddingLeft) || 0) + 5 + pen.measureText(line.text).width, wide - 82);
  }
  function point(host, seat, choices) {
    var was = PT && PT.node.isConnected ? PT.node.getBoundingClientRect() : null;
    if (PT) { PT.off(); PT = null; }
    if (!host || !seat) return;
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path"), node = el("span", "cplpf-point", [svg]), watch = null, ends = [], flight = null, later = 0, on = null;
    svg.setAttribute("viewBox", "0 0 141 121"); path.setAttribute("d", "M70.5 6 135 116 70.5 79 6 116Z"); svg.appendChild(path);
    node.setAttribute("aria-hidden", "true");
    host.appendChild(node);
    var still = typeof node.animate !== "function" || window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function pose(x, y, turn) { return "translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px) rotate(" + (turn || 180).toFixed(1) + "deg)"; }
    function spot(t) {   // over the top edge of a choice, or at the end of the words
      var h = host.getBoundingClientRect(), r = t.getBoundingClientRect(), x = r.left - h.left, y = r.top - h.top;
      return t === seat ? [x + (t.options ? reach(t, r.width) : r.width) + 12, y + r.height / 2 - 15] : [x + Math.min(r.width / 2, 130) - 18, y - 24];
    }
    function rest(t) { var s = spot(on = t); node.style.transform = pose(s[0], s[1]); }
    function go(t) {   // the style's own transition carries it, from wherever it is
      clearTimeout(later);
      if (t === on) return;
      if (flight) {
        node.style.transition = "none"; node.style.transform = window.getComputedStyle(node).transform; node.getBoundingClientRect();
        flight.cancel(); flight = null; node.style.transition = "";
      }
      rest(t);
    }
    function heard(t, name, f) { t.addEventListener(name, f); ends.push(function () { t.removeEventListener(name, f); }); }
    rest(seat);
    (choices || []).forEach(function (t) { ["pointerenter", "focus"].forEach(function (n) { heard(t, n, function () { go(t); }); }); ["pointerleave", "blur"].forEach(function (n) { heard(t, n, function () { clearTimeout(later); later = setTimeout(function () { go(seat); }, 260); }); }); });
    if (typeof window.ResizeObserver === "function") { watch = new window.ResizeObserver(function () { rest(on); }); watch.observe(host); }
    PT = { node: node, off: function () { clearTimeout(later); ends.forEach(function (f) { f(); }); if (watch) watch.disconnect(); if (node.parentNode) node.parentNode.removeChild(node); } };
    if (still) return;
    /* The sweep: one leg to each choice, last to first, and one to the words. It slows at a choice and never stops there, rises
       a little between two of them, and leans the way it goes. */
    var h = host.getBoundingClientRect(), stops = (choices || []).map(spot).reverse(), first = stops[0] || spot(seat), at = [was ? [was.left - h.left, was.top - h.top] : [Math.min(first[0] + 80, h.width - 40), first[1] - 56]].concat(stops, [spot(seat)]), k = [], ms = 0;
    for (var i = 1; i < at.length; i++) {
      var p = at[i - 1], q = at[i], dx = q[0] - p[0], dy = q[1] - p[1], far = Math.sqrt(dx * dx + dy * dy), took = Math.max(650, Math.min(was && i === 1 ? 2200 : 1300, 350 + far * 2.8)), steps = Math.ceil(took / 40), lift = i === 1 && was ? 18 : i > 1 && i < at.length - 1 ? 12 : 0, across = Math.abs(dx) > Math.abs(dy);
      for (var n = i > 1 ? 1 : 0; n <= steps; n++) {
        var t = n / steps, go1 = i === 1 || i === at.length - 1 ? i === 1 && at.length > 2 ? t * (2 - t) * .85 + t * .15 : t * t * (3 - 2 * t) : t - .7 * Math.sin(2 * Math.PI * t) / (2 * Math.PI), up = lift * (1 - Math.cos(2 * Math.PI * go1)) / 2;
        k.push({ t: ms + took * t, transform: pose(p[0] + dx * go1 + (across ? 0 : up), p[1] + dy * go1 - (across ? up : 0), 180 - Math.max(-9, Math.min(9, dx / 30)) * Math.sin(Math.PI * go1)), opacity: was || i > 1 ? 1 : Math.min(1, t * 2.5) });
      }
      ms += took;
    }
    flight = node.animate(k.map(function (x) { return { offset: Math.min(1, x.t / ms), transform: x.transform, opacity: x.opacity }; }), { duration: ms });
    flight.onfinish = function () { flight = null; };
  }
  F.point = point;
  F.bar = bar;
  F.set = set; F.seat = seat; F.arriveAt = arriveAt; F.strip = strip; F.parts = parts; F.ensureCss = ensureCss;
  F.view = view; F.pick = pick; F.el = el; F.clear = clear; F.slashed = slashed; F.word = word; F.next = next; F.box = box; F.card = card; F.peak = peak; F.face = face;
  F.onScreen = function (page) { return !!(P && P.band.isConnected && page && page.parentNode === P.band.parentNode); };
  F.CSS = CSS;
  window.CPL_PATHWAYS_FRAME = F;
})();
