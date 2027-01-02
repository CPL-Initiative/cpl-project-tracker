/* cobi_front.js: COBI's front. One sky across the top with the colleges standing in it, the menu as words, and Today.
 *
 * It is drawn over the page that is already there. The old header, the old side menu and the large cards stay in the
 * document: this script moves the live controls into their new places (the search box, the sign-in, the theme, About,
 * the refresh button), and it reads the menu from the old one each time that changes. So every view, address, site
 * filter, Admin arrangement and sign-in goes on working through the code that already owns it.
 *
 *   ON            the switch, on for everyone since December 28, 2026.
 *   ?front=old    brings the old front back for the visit: this script then leaves the page exactly as it found it. It
 *                 goes with the old header, side menu and cards, a week after the switch. ?front=new undoes it.
 *
 * What it draws, and where each part gets its facts
 *   the three figures   window.CPL_DATA.kpis, with the workplan's own goals for the year (CPL_DATA.workplan_goals)
 *   the ridges          window.COLLEGE_ACTIVITY_DATA, on the skylines in cobi_front/ridges.json (U.S. Geological Survey)
 *   the bars            the same figures, by district; kb/reference/funding_college_map.json names each college's district
 *   growth, changes     kpi_history.json; growth counts from the first day kept
 *   the week            kb/status/front_week.json (kb/_build_front_week.py), one sentence at a time beside the figures, with the
 *                       colleges it names lit on the range
 *   the menu            nav.cpl-tabs, with one written line for each view (LINES); a view with no line shows by name
 *   on view             the places chosen on the Admin tab's Front page card (nav_overlay.js, front); WALL when none are
 *
 * It draws once every script has arrived. Until then the sky, the logo and the three figures stand still in their places
 * (drawStill), the numbers read from the old cards.
 *
 * Three rules it keeps
 *   A figure that is missing is left out, never shown as zero. A total under ten reads "fewer than 10".
 *   If anything fails while it draws, it puts back what it moved and the old front shows.
 *   No colors here: every one is a token in the two HTMLs (--front-*), so dark needs no second rule.
 *
 * Tests: tests/cobi_front.test.js (the rules), tests/cobi_front_contrast.js (the words over the sky) and
 * tests/cobi_front_still.js (the first moments), both measured in a browser, and the cobi-front targets in
 * a11y.config.js. The plan: docs/plans/cobi_front_end_live_build.md. */
(function () {
  "use strict";
  var ON = true;
  var KEY = "cobiFront", root = document.documentElement;

  /* ---------- the switch ---------- */
  function framed() {
    try { return window.self !== window.top && /[?&]framed=1(?:&|$)/.test(location.search); } catch (e) { return true; }
  }
  function asked() {
    var m = /[?&]front=(new|old)(?:&|$)/.exec(location.search), v = m && m[1];
    try { if (v) sessionStorage.setItem(KEY, v); else v = sessionStorage.getItem(KEY); } catch (e) { /* no storage: the address decides */ }
    return v;
  }
  var want = asked(), on = !framed() && (want ? want === "new" : ON);
  var FRONT = window.COBI_FRONT = { on: on };
  if (!on) return;

  /* ---------- small tools ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function num(n) { return Math.round(n).toLocaleString("en-US"); }
  function few(n) { return n < 10 ? "fewer than 10" : num(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function list(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function make(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; }
  function get(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }); }
  function tabs() { return window.CPL_TABS || {}; }
  /* a published figure ("64,874", "$486M") as a number; null when there is none, so that it can be left out */
  function value(v) {
    if (v && typeof v === "object") v = v.value;
    var m = /^\s*\$?([\d,]+(?:\.\d+)?)\s*[MB]?\s*$/.exec(String(v == null ? "" : v));
    return m ? parseFloat(m[1].replace(/,/g, "")) : null;
  }
  /* units for each student served, to one decimal; nothing where either is missing or zero */
  function per(units, students) { var n = units > 0 && students > 0 ? (units / students).toFixed(1) : ""; return n > 0 ? n : ""; }
  function data() { return window.CPL_DATA || {}; }
  function kpi(k) { return (data().kpis || {})[k]; }
  /* the three ranges from front to back, for students, units applied and units transcribed: the color, where its foot begins, the
     light its crest takes, and the light its bar takes, in percent. Brown takes a little less, so the pale bar stands clear of it */
  var RANGES = [["near", 1, 0.42, 42], ["mid", 0.82, 0.46, 40], ["far", 0.82, 0.55, 55]];

  /* ---------- the look ---------- */
  function mix(color, pct) { return "color-mix(in srgb,var(" + color + ") " + pct + "%,transparent)"; }
  /* The light comes from the corner in rays: an angle, and how strong the ray is there. */
  function fan(color, rays) {
    return "conic-gradient(from 90deg at -20px -46px," + rays.map(function (r) { return mix(color, r[1]) + " " + r[0] + "deg"; }).join(",") + ")";
  }
  var WHITE = [[0, 0], [3, 7.5], [6, 21.6], [9, 9.4], [13.5, 43.2], [18, 16], [23, 47], [28.5, 13.2], [34, 31], [40, 7.5], [47, 21.6], [55, 4.7], [63, 11.3], [74, 0]];
  var GOLD = [[0, 0], [0.4, 0], [3.4, 34], [4.6, 34], [7.6, 0], [19.1, 0], [20.5, 11], [21.1, 11], [22.5, 0], [56, 0], [58.5, 16], [59.5, 16], [62, 0],
    [63.4, 0], [67.3, 34], [68.7, 34], [72.6, 0], [73.2, 0], [77.2, 27], [78.8, 27], [82.8, 0], [360, 0]];
  function mask(m) { return "-webkit-mask-image:" + m + ";mask-image:" + m; }
  /* A word that acts is blue, and white in the dark: --link-text says which. Lines, bars and focus rings keep --cobalt. */
  var LINK = "var(--link-text,var(--cobalt))";
  var HALO = "text-shadow:" + ["0 0 1px", "0 0 2px", "0 0 4px", "0 0 6px", "0 0 2px", "0 0 3px", "0 0 5px", "0 0 8px", "0 0 14px"].map(function (s) { return s + " var(--front-halo)"; }).join(",");
  function sky(stops) { return "linear-gradient(180deg," + stops.map(function (s, i) { return "var(--front-sky-" + (s[1] == null ? i : s[1]) + ") " + s[0]; }).join(",") + ")"; }

  /* Views that open with a header of their own (2026-12-31). COBI's header leaves the page there, and the view's back
     path begins with FRONT.begun(): COBI's own page, or the view the visit came from. CPL Pathways draws its whole header.
     A view named here in words has a band and no way back on it, so COBI keeps one row over that band: the way back to the
     name, Resource Links and the account. The band slides up under the row, which is --cfr-row high, and the two read as one. */
  var BARE = { "cpl-pathways": true, "commons": "College Collections" };
  var F = "html.cfr-on ", H = F + ".header", IN = "html.cfr-on[data-cfr-state=inside] ", ROW = "html.cfr-on[data-cfr-state=inside][data-cfr-bare=row] ";
  var CSS = [
    /* the ground: plain paper, and the whole width of the window now that no menu stands beside the view */
    "html.cfr-on{--cfr-edge:clamp(18px,3.6vw,56px);--cfr-show:'Playfair Display',Georgia,serif;--cfr-text:'Source Sans 3',system-ui,sans-serif;background:var(--surface-opaque)!important}",
    F + "body::before," + F + ".cplfl-bg," + F + ".cpl-sidebar," + F + ".cpl-hamburger," + F + "#tab-dashboard .tab-teaser-grid{display:none!important}",
    F + ".cpl-layout{grid-template-columns:minmax(0,1fr)}",
    F + "main.cpl-main:focus{outline:none}",
    /* the band */
    H + "{display:block;position:relative;isolation:isolate;z-index:150;padding:0;border:0;box-shadow:none;color:var(--on-seal-blue);background:var(--seal-blue)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;height:min(740px,100vh);min-height:600px;font:400 1.0625rem/1.5 var(--cfr-text)}",
    F + ".header>*{visibility:hidden}html.cfr-on.cfr-ready .header>*{visibility:visible}",
    "html.cfr-on[data-cfr-bare] .header{display:none}",
    /* until the page has loaded, the still stands in the band, each part where the front will draw it (drawStill). The old
       header's parts still take room there, unseen, so on a view the band is held to the height it will have. CPL Analytics
       waits, since Today is drawn above it. */
    F + ".cfr-still{position:absolute;inset:0;visibility:visible;pointer-events:none}html.cfr-on .cfr-still .cfr-bar{height:66px}html.cfr-on .cfr-still :is(.cfr-way,.cfr-under),html.cfr-on:not(.cfr-ready) #cplAnalyticsWrapper{visibility:hidden}",
    "@media(min-width:901px){html.cfr-on:not(.cfr-ready)[data-cfr-state=inside] .header{height:216px}}",
    H + " .cobi-brand," + F + ".cfr-vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
    H + " .cobi-brand h1{color:inherit}",
    H + " .cobi-orgswitch{display:none}",
    F + ":is(.header,.cfr) *{box-sizing:border-box}",
    /* beside an open side panel the band keeps the whole width of the window: the panel starts under it (underBand() says
       where), and what opens from the band lies over the panel */
    H + ":focus-within,html.cfr-on.cfr-up .header{z-index:9500}",
    F + ":is(.cdd-panel,#tab-csm-workspace .drawer){top:var(--cfr-under,0px)}",
    "@media(min-width:900px){" + F + ":is(.cplpw-panel,.cpladp-panel){top:var(--cfr-under,0px)}" + F + "body.cplpw-panel-on>.header{margin-right:calc(-1*min(520px,100vw))}}",
    "@media(min-width:1200px){" + F + ".sbar{top:var(--cfr-under,0px)}html.cfr-on.sbar-open .header{margin-right:calc(-1*var(--sierra-bar-w,420px))}}",
    /* words that act: no box, no fill, and no line under them until they are pointed at */
    F + ".cfr-w{display:inline-block;min-width:24px;min-height:24px;margin:0;padding:0;border:0;background:none;color:" + LINK + ";font:inherit;text-align:left;text-decoration:none;cursor:pointer}",
    F + ".cfr-w:is(:hover,:focus-visible){text-decoration:underline;text-underline-offset:.22em}",
    H + " :focus-visible{outline:3px solid var(--front-gold);outline-offset:3px;border-radius:3px}",
    F + ".cfr-panel :focus-visible,html.cfr-on .cfr-home :focus-visible,html.cfr-on .cfr-dock :focus-visible{outline:3px solid var(--focus-ring);outline-offset:3px;border-radius:3px}",
    F + ":is(.cfr-panel,.cfr-home,.cfr-below) :is(h2,h3)[tabindex]:focus{outline:none}",
    H + " :is(.cfr-bar,.cfr-menu,.cfr-lead)>.cfr-w," + H + " :is(.cfr-lead,.cfr-week) .cfr-w{color:var(--on-seal-blue)}",
    F + ".cfr-skip{position:absolute;left:12px;top:-80px;z-index:400;padding:8px 14px;background:var(--surface-opaque);color:" + LINK + ";font:600 1.0625rem/1.5 var(--cfr-text)}html.cfr-on .cfr-skip:focus{top:10px}",
    /* the sky, its light and the seal */
    F + ".cfr-sky{position:absolute;inset:0;overflow:hidden;z-index:-2}html.cfr-on .cfr-sky>*{position:absolute;inset:0}",
    F + ".cfr-veil{background:" + sky([["0"], ["26%"], ["50%"], ["74%"], ["100%"]]) + "}",
    F + ".cfr-beam{background:radial-gradient(ellipse 158px 92px at 0 -10px,color-mix(in srgb,color-mix(in srgb,var(--front-beam) 41%,var(--on-seal-blue)) 95%,transparent)," + mix("--front-beam", 58.9) + " 34%," + mix("--front-beam", 0) + " 100%)," + fan("--front-beam", WHITE) + ",radial-gradient(ellipse 62% 300px at 0 0," + mix("--front-beam-deep", 40) + "," + mix("--front-beam-deep", 0) + " 100%);" + mask("radial-gradient(ellipse 118% 780px at -20px -46px,black 12%,rgb(0 0 0/.8) 45%,rgb(0 0 0/.12) 100%)") + "}",
    F + ".cfr-warm{background:radial-gradient(ellipse 150px 118px at -26px -34px," + mix("--front-sun", 90) + " 24%," + mix("--front-ray", 50) + " 50%," + mix("--front-ray", 15) + " 75%," + mix("--front-ray", 0) + " 100%)," + fan("--front-ray", GOLD) + ";" + mask("radial-gradient(ellipse 620px 470px at -20px -46px,black 22%,rgb(0 0 0/.5) 52%,transparent 100%)") + "}",
    F + ".cfr-sky>img{inset:auto;left:-171px;top:-183px;width:590px;height:590px;max-width:none}",
    /* the bar: the logo, the site, the search box, the account */
    F + ".cfr-bar{display:flex;align-items:center;gap:clamp(14px,2.4vw,36px);padding:16px var(--cfr-edge) 6px}",
    F + ".cfr-mark{display:block;flex:none}html.cfr-on .cfr-mark img{display:block;height:34px;width:auto}",
    F + ".cfr-bar .cfr-w{flex:none}html.cfr-on .cfr-bar .cfr-site{flex:0 1 auto;min-width:0}",
    H + " #cobiQsSlot{position:relative;order:0;flex:1 1 0;min-width:0;width:auto;max-width:620px;margin:0 auto!important;padding:0;border:0}",
    H + " #cobiQsSlot .qs-row{display:block}" + H + " #cobiQsSlot .qs-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);color:var(--on-seal-blue)}",
    H + " #cobiQsSlot .qs-input{display:block;width:100%;height:44px;margin:0;padding:0 20px;border:0;border-radius:22px;background:var(--front-pill);color:var(--front-pill-ink);font:400 1.0625rem/1.5 var(--cfr-text);box-shadow:none}",
    H + " #cobiQsSlot .qs-input:focus-visible{outline:3px solid var(--front-gold);outline-offset:3px;border-radius:22px}",
    H + " #cobiQsSlot .qs-input::placeholder{color:var(--front-pill-hint);opacity:1;font-style:normal}",
    H + " #cobiQsSlot .qs-suggest-list{left:0;right:0;top:50px;max-height:min(420px,calc(100vh - 140px));overflow:auto;padding:8px 0;border:0;border-radius:14px;background:var(--surface-opaque);box-shadow:0 18px 50px " + mix("--front-halo", 40) + ";z-index:9}",
    H + " #cobiQsSlot .qs-suggest-item{display:block;padding:7px 20px;border:0;background:none;color:" + LINK + ";font:400 1.0625rem/1.5 var(--cfr-text);cursor:pointer}",
    H + " #cobiQsSlot .qs-suggest-item:is(:hover,.qs-active){background:var(--front-mist);text-decoration:underline;text-underline-offset:.22em}",
    H + " #cobiQsSlot .qs-suggest-name{color:" + LINK + ";font-weight:400}" + H + " #cobiQsSlot .qs-suggest-meta{display:inline-block;margin:0 0 0 8px;color:var(--text-muted);font-size:.9375rem}",
    H + " #cobiQsSlot .qs-status{position:absolute;left:20px;right:20px;top:47px;margin:0;color:var(--on-seal-blue);font:400 .9375rem/1.4 var(--cfr-text);" + HALO + "}",
    /* the menu, and what opens under it */
    F + ".cfr-nav{position:relative;z-index:8}",
    F + ".cfr-menu{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 clamp(14px,2.3vw,34px);padding:6px var(--cfr-edge) 0}",
    F + ".cfr-menu .cfr-w{padding:8px 0;border-bottom:3px solid transparent;font-weight:600}html.cfr-on .cfr-menu .cfr-w[aria-current]{border-color:var(--front-gold)}html.cfr-on .cfr-menu .cfr-all{margin-left:auto}",
    F + ".cfr-panel{position:absolute;left:0;right:0;top:calc(100% - 5px);max-height:calc(100vh - 128px);overflow:auto;padding:26px var(--cfr-edge) 30px;background:var(--surface-opaque);color:var(--text-body);box-shadow:0 30px 60px " + mix("--front-halo", 30) + "}html.cfr-on .cfr-panel[hidden]{display:none}",
    F + ".cfr-panel h2{margin:0 0 14px;color:var(--text-strong);font:600 1.625rem/1.2 var(--cfr-show)}html.cfr-on .cfr-group+.cfr-group{margin-top:22px}",
    F + ".cfr-panel ul{columns:3 300px;column-gap:44px;margin:0;padding:0;list-style:none}html.cfr-on .cfr-panel li{break-inside:avoid;padding:0 0 15px}",
    F + ".cfr-panel li .cfr-w{font-weight:600}html.cfr-on .cfr-panel li span,html.cfr-on .cfr-note{display:block;color:var(--text-muted);font-size:.96875rem;line-height:1.35}",
    F + ".cfr-panel li .cfr-vh,html.cfr-on .cfr-shelf .cfr-vh{position:absolute}",
    F + ":is(.cfr-close,.cfr-panel .cfr-site,.cfr-panel .cfr-more){display:none}",
    /* the account: the page's own controls, each on a line with what it does */
    F + ".cfr-panel .cobi-utility{display:grid;justify-self:stretch;grid-template-columns:repeat(auto-fill,minmax(min(400px,100%),1fr));gap:0 44px;align-items:start;color:var(--text-body)}html.cfr-on .cfr-row{display:flex;flex-direction:column;align-items:flex-start;min-width:0;padding:0 0 15px}html.cfr-on .cfr-row>:is(.cobi-ident,.cobi-about){display:contents}html.cfr-on .cfr-row .cfr-note{order:1}",
    F + ".cfr-row :is(.cobi-ident-btn,#cobiAboutBtn,#cobiPaintingLink,#refreshBtn){display:inline-flex!important;width:auto;min-height:24px;padding:0!important;color:" + LINK + "!important;font:600 1.0625rem/1.5 var(--cfr-text)!important;text-decoration:none!important}",
    F + ".cfr-row :is(.cobi-ident-btn,#cobiAboutBtn,#cobiPaintingLink,#refreshBtn):is(:hover,:focus-visible){text-decoration:underline!important;text-underline-offset:.22em}",
    F + ".cfr-row #cobiAboutBtn::after,html.cfr-on .cfr-row .cobi-ident-btn>span+span{display:none}",
    F + ".cfr-row .cobi-theme{display:inline-flex;align-items:center;gap:8px}html.cfr-on .cfr-row .cobi-theme>span{display:inline;color:var(--text-strong);font:600 1.0625rem/1.5 var(--cfr-text)}html.cfr-on .cfr-row .cobi-theme select{flex:none;width:auto;color:" + LINK + ";font:600 1.0625rem/1.5 var(--cfr-text)}",
    F + ".cfr-row :is(.cobi-ident-pane,.cobi-about-panel){position:static;order:2;align-self:stretch;width:auto;max-width:640px;max-height:none;margin:10px 0;padding:14px 16px;border:1px solid var(--front-line);border-radius:10px;box-shadow:none;background:var(--front-mist);overflow:visible}",
    F + ".cfr-panel .last-updated{grid-column:1/-1;margin:6px 0 0!important;color:var(--text-muted)!important;font:400 .96875rem/1.4 var(--cfr-text)!important;white-space:normal}",
    /* the other views beside the one that is open */
    F + ".cfr-shelf{display:none;flex-wrap:wrap;gap:2px clamp(14px,2vw,28px);padding:8px var(--cfr-edge) 0}" + IN + ".cfr-shelf{display:flex}" + IN + ".cfr-shelf:empty{display:none}",
    H + " .cfr-shelf .cfr-w{color:var(--on-seal-blue)}" + H + " .cfr-shelf .cfr-w[aria-current]{font-weight:600}",
    /* the three figures, at one size */
    F + ".cfr-lead{position:relative;z-index:2;display:grid;grid-template-columns:repeat(3,1fr);gap:0 clamp(22px,3vw,46px);width:calc(min(63%,940px) + var(--cfr-edge));padding:23px 0 0 var(--cfr-edge)}",
    F + ".cfr-lead p{margin:0}html.cfr-on .cfr-big{font:600 clamp(2.5rem,4.8vw,4.5rem)/1 var(--cfr-show);font-variant-numeric:lining-nums;letter-spacing:-.012em}html.cfr-on .cfr-big .cfr-w:hover{text-decoration:none}",
    F + ".cfr-say{display:flex;align-items:center;gap:9px;min-height:28px;margin:10px 0 2px;padding:2px 0;font-size:1.125rem;line-height:1.3;font-weight:600}" + H + " .cfr-lead .cfr-say[aria-pressed=true]{color:var(--front-sun)}html.cfr-on .cfr-say svg{flex:none;width:28px;height:15px}",
    F + ".cfr-way{position:relative;height:2px;margin:20px 0 12px!important;background:" + mix("--on-seal-blue", 42) + "}html.cfr-on .cfr-way i{position:absolute;left:var(--cfr-p);top:1px;width:12px;height:12px;border-radius:50%;background:var(--front-sun);transform:translate(-50%,-50%)}",
    F + ":is(.cfr-to,.cfr-per){color:var(--front-soft);font-size:1rem;line-height:1.4}html.cfr-on .cfr-yr{grid-column:1/-1;justify-self:start;margin-top:12px!important;font-weight:600}",
    /* the average hangs under the goal's line, level with See 2030, so the range below keeps its height */
    F + ".cfr-under{position:relative}" + F + ".cfr-per{position:absolute;left:0;top:100%;white-space:nowrap}",
    /* this week in the colleges, in the band's right third. Every sentence lies in one stack, so the tallest keeps the room and
       nothing below moves when the next one comes; fitWeek() settles their size. The words by the range stay under both */
    F + ".cfr-week{position:relative;z-index:2;min-height:var(--cfr-room,0px);margin:0 var(--cfr-edge) 0 max(66.6%,calc(min(63%,940px) + 2*var(--cfr-edge)));padding:20px 0 40px}@media(min-width:901px){html.cfr-on[data-cfr-week] .header>.cfr-lead{float:left}html.cfr-on[data-cfr-week] .cfr-how{clear:left}}",
    F + ".cfr-week h2{margin:0 0 6px;color:var(--on-seal-blue);font:600 1.0625rem/1.4 var(--cfr-text)}" + F + ".cfr-lines{display:grid;font:600 var(--cfr-line,1.6875rem)/1.23 var(--cfr-show);font-variant-numeric:lining-nums}",
    F + ".cfr-lines p{grid-area:1/1;margin:0;text-wrap:balance;opacity:0;visibility:hidden;transition:opacity .35s,visibility 0s .35s}" + F + ".cfr-lines .cfr-now{opacity:1;visibility:visible;transition:opacity .45s .35s}",
    F + ".cfr-turns{display:flex;gap:0 20px;margin-top:10px;font:600 .9375rem/1.6 var(--cfr-text)}" + F + ".cfr-turns [hidden]{display:none}" + F + ".cfr-turns [data-word]::after{content:attr(data-word);display:block;height:0;overflow:hidden;visibility:hidden}",
    F + ".cfr-panel .cfr-told{columns:auto}" + F + ".cfr-panel .cfr-told li{padding:0 0 10px;font-size:1.1875rem;text-wrap:pretty}" + F + "#cfr-panel-week .cfr-close{display:block;float:right;margin-left:20px;font-weight:600}",
    /* the colleges */
    F + ".cfr-range{position:absolute;left:0;right:0;top:112px;bottom:0;touch-action:pan-y}html.cfr-on .cfr-range svg{position:absolute;inset:0;display:block;width:100%;height:100%}" + H + " .cfr-range:focus-visible{outline-offset:-6px}",
    F + ".cfr-ridge{stroke-opacity:.3;transition:opacity .5s,fill-opacity .25s,stroke-opacity .25s}html.cfr-on .cfr-tp{fill:none;stroke:var(--front-contour);stroke-width:.8;stroke-linejoin:round}html.cfr-on .cfr-pick{fill:none;stroke:var(--on-seal-blue);stroke-width:2.4;stroke-linejoin:round}",
    F + ".cfr-rise{transform-box:view-box;transform-origin:0 100%;transition:transform 1.8s cubic-bezier(.3,.7,.2,1)}html.cfr-on[data-cfr-year] .cfr-rise{transform:scaleY(1.2)}",
    ["s", "a", "t"].map(function (k) { return "html.cfr-on[data-cfr-ridge=" + k + "] .cfr-ridge:not(.cfr-ridge-" + k + "){opacity:.3}"; }).join(""),
    F + ".cfr-tag{position:absolute;margin:0;padding-bottom:9px;transform:translate(-50%,-100%);color:var(--on-seal-blue);font-size:.9375rem;line-height:1.2;font-weight:600;white-space:nowrap;pointer-events:none;transition:opacity .5s;" + HALO + "}html.cfr-on[data-cfr-year] .cfr-tag{opacity:0}",
    /* the colleges that sentence names: a soft gold light on each one's mountain, or its bars, and its name above on a thread of the
       same gold. They come and go with the words, and a name in their way steps back meanwhile */
    F + ".cfr-lights{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none}" + F + ".cfr-lights>*{transition:opacity .35s;animation:cfr-comes .45s .35s backwards}" + F + ".cfr-lights>.cfr-goes,html.cfr-on[data-cfr-year] .cfr-lights>*," + F + ".cfr-moving .cfr-lights>*," + F + ".cfr-tags>.cfr-yields{opacity:0}",
    F + ".cfr-glow{position:absolute;transform:translate(-50%,-50%);background:radial-gradient(closest-side," + mix("--front-ray", 58) + "," + mix("--front-ray", 27) + " 48%," + mix("--front-ray", 0) + ");mix-blend-mode:screen}" + F + ".cfr-lights .cfr-tag{z-index:1}",
    F + ".cfr-lights .cfr-tag::after{content:'';position:absolute;left:calc(50% + var(--cfr-aside) - 1px);top:calc(100% - 5px);width:2px;height:var(--cfr-drop);background:linear-gradient(180deg,var(--front-ray)," + mix("--front-ray", 0) + ")}" + F + ".cfr-name.cfr-lit{color:var(--front-sun)}",
    F + ".cfr-tip{position:absolute;z-index:4;width:max-content;max-width:min(420px,calc(100vw - 24px));transform:translate(-50%,-100%);padding:10px 16px 12px;border-radius:10px;background:var(--surface-opaque);color:var(--text-body);box-shadow:0 10px 34px " + mix("--front-halo", 34) + ";font-size:.96875rem;line-height:1.35;pointer-events:none}html.cfr-on .cfr-tip[hidden]{display:none}",
    F + ".cfr-tip b{display:block;color:var(--text-strong);font:600 1.1875rem/1.25 var(--cfr-show)}html.cfr-on .cfr-tip small{display:block;margin-top:6px;color:var(--text-muted);font-size:.90625rem}",
    /* how the range is shown: two quiet controls, every name in small faint letters, and one row of bars. Behind the names and the
       bars the sky keeps the deeper blue it has higher up, so that both stand out on it. A bar has the lit face of its
       range, which is light on the color of its mark, and the mark turns that color with it */
    F + ".cfr-how{position:relative;z-index:3;top:-26px;display:flex;justify-content:flex-end;gap:0 34px;padding:0 var(--cfr-edge);pointer-events:none}html.cfr-on .cfr-how>div{display:flex;gap:0 18px}html.cfr-on .cfr-how[hidden]," + IN + ".cfr-how{display:none}",
    H + " .cfr-how .cfr-w{color:var(--front-soft);pointer-events:auto}" + H + " .cfr-how .cfr-w[aria-pressed=true]{color:var(--on-seal-blue);font-weight:600}html.cfr-on .cfr-how .cfr-w::after{content:attr(data-word);display:block;height:0;overflow:hidden;visibility:hidden;font-weight:600}",
    F + ".cfr-veil::before," + F + ".cfr-veil::after{content:'';position:absolute;inset:0;opacity:0;transition:opacity .7s;background:linear-gradient(180deg,transparent 14%,var(--front-sky-1) 26%,var(--front-sky-2))}" + F + ".cfr-veil::after{background:linear-gradient(180deg,transparent 18%,var(--front-sky-0) 52%,var(--front-sky-1))}html.cfr-on[data-cfr-look~=names] .cfr-veil::before,html.cfr-on[data-cfr-look~=bars] .cfr-veil::after{opacity:1}",
    F + ".cfr-name{position:absolute;left:0;top:0;margin:0;color:var(--front-faint);font-size:10px;line-height:1;writing-mode:vertical-rl;white-space:nowrap;pointer-events:none;transition:opacity .25s,color .5s}",
    F + ".cfr-range stop{transition:stop-color .7s}" + RANGES.map(function (r, i) {
      var k = "sat"[i], bars = "html.cfr-on[data-cfr-look~=bars] ";
      return "html.cfr-on{--cfr-" + k + ":color-mix(in srgb,var(--front-lit) " + r[3] + "%,var(--front-mark-" + r[0] + "))}html.cfr-on .cfr-ridge-" + k + "{--cfr-bar:var(--cfr-" + k + ")}" + bars + "#cfr-m" + (i + 1) + " stop{stop-color:var(--cfr-" + k + ")!important}" + bars + "[data-cfr-ridge=" + k + "]>svg>path{fill:var(--cfr-" + k + ")!important}";
    }).join("") + F + ".cfr-say path{transition:fill .7s}",
    F + ".cfr-zero{fill:" + mix("--on-seal-blue", 42) + "}html.cfr-on .cfr-ridge>rect{fill:currentColor}html.cfr-on .cfr-thins{color:var(--cfr-bar)!important;transition:color .7s}@keyframes cfr-lands{from{color:var(--cfr-bar)}}html.cfr-on .cfr-lands{animation:cfr-lands .7s}",
    /* while the range moves, the ridge itself takes the light and the lines off its shapes, which hold their own color */
    F + ".cfr-gap{fill:color-mix(in srgb,var(--front-mark-mid) 50%,var(--front-near-foot))}html.cfr-on[data-cfr-look~=bars] .cfr-range:not(.cfr-moving) .cfr-rise{shape-rendering:crispEdges}html.cfr-on .cfr-ridge>:is(rect,[fill*=cfr-m]){fill-opacity:1}html.cfr-on .cfr-moving .cfr-ridge{fill-opacity:0;stroke-opacity:0}html.cfr-on .cfr-moving svg{will-change:transform}html.cfr-on .cfr-moving .cfr-name{opacity:.35}",
    "@keyframes cfr-comes{from{opacity:0}}html.cfr-on .cfr-tags>.cfr-comes{animation:cfr-comes .3s .2s backwards}html.cfr-on .cfr-moving .cfr-tags>.cfr-comes{animation-delay:.4s}html.cfr-on .cfr-tags>.cfr-goes{opacity:0;transition:opacity .25s}html.cfr-on[data-cfr-look] .cfr-rise{transform:none;transition-duration:.7s}",
    /* a narrow window swipes */
    F + ".cfr-swipes{overflow-x:scroll;overflow-y:hidden;touch-action:pan-x pan-y;scrollbar-width:thin;scrollbar-color:" + mix("--on-seal-blue", 45) + " transparent}",
    "@media(max-width:900px){" + F + ".cfr-how{top:4px;justify-content:flex-start;gap:0 28px}" + F + ".cfr-name{font-size:11px;line-height:1.05}" + F + ".cfr-veil::before{background:linear-gradient(180deg,transparent 34%,var(--front-sky-1) 46%,var(--front-sky-2))}}",
    "@media(prefers-reduced-motion:reduce){" + F + ".cfr-veil::before," + F + ".cfr-veil::after," + F + ".cfr-say path," + F + ".cfr-range *{transition:none!important;animation:none!important}}@media print{" + F + ".cfr-how{display:none!important}}",
    /* a view that is open: a short band, with the range still along its foot */
    IN + ".header{height:auto;min-height:216px;padding-bottom:66px}" + IN + ".cfr-lead," + IN + ".cfr-week," + IN + ".cfr-tag," + IN + ".cfr-tip," + IN + ".cfr-home{display:none}",
    IN + ".cfr-range{top:auto;height:66px;pointer-events:none}" + IN + ".cfr-veil{background:" + sky([["0", 0], ["40%", 0], ["100%", 2]]) + "}",
    F + ".cfr-here{display:flex;flex-wrap:wrap;gap:4px 26px;padding:14px var(--cfr-edge) 0;font:600 1.0625rem/1.5 var(--cfr-text)}html.cfr-on .cfr-here:empty{display:none}",
    /* Today, under the band */
    F + ".cfr-home{padding:0 var(--cfr-edge);color:var(--text-body);font:400 1.0625rem/1.5 var(--cfr-text)}html.cfr-on .cfr-home :is(p,h2,h3,figure){margin:0}",
    F + ".cfr-cap{padding:16px 0 0;color:var(--text-muted);font-size:1rem;max-width:var(--cpl-measure,none)}",
    F + ".cfr-figs{display:grid;grid-template-columns:repeat(4,1fr);gap:28px clamp(24px,4vw,64px);padding:34px 0 26px}html.cfr-on .cfr-figs:empty{display:none}html.cfr-on .cfr-figs h2{color:var(--text-body);font:600 1.0625rem/1.3 var(--cfr-text)}",
    F + ".cfr-n{font:600 clamp(2.25rem,3.7vw,3.375rem)/1.08 var(--cfr-show);font-variant-numeric:lining-nums;letter-spacing:-.01em}html.cfr-on .cfr-plus{margin-right:.07em}html.cfr-on .cfr-figs svg{display:block;width:100%;height:46px;margin:8px 0 6px;overflow:visible}html.cfr-on .cfr-figs svg path{fill:none;stroke:var(--cobalt);stroke-width:2.2;stroke-linejoin:round;vector-effect:non-scaling-stroke}html.cfr-on .cfr-figs p:last-child{color:var(--text-muted);font-size:1rem;line-height:1.38}",
    F + ".cfr-also{display:flex;flex-wrap:wrap;gap:8px 40px;padding:18px 0;border-top:1px solid var(--front-line)}html.cfr-on .cfr-also b{font-weight:600}html.cfr-on .cfr-also .cfr-w{font-weight:600}html.cfr-on .cfr-also a{margin:0 -4px;padding:0 4px}",
    F + ".cfr-more{display:flex;flex-wrap:wrap;gap:6px 26px;padding:2px 0 0;font-weight:600}",
    F + ".cfr-fold{padding:18px 0 0}html.cfr-on .cfr-fold[hidden]{display:none}html.cfr-on .cfr-fold>h2,html.cfr-on .cfr-two{color:var(--text-strong);font:600 clamp(1.75rem,2.8vw,2.5rem)/1.15 var(--cfr-show)}html.cfr-on .cfr-fold .cpl-path{margin:0}",
    F + ".cfr-scroll{overflow-x:auto;margin-top:12px}html.cfr-on .cfr-table{width:100%;table-layout:fixed;border-collapse:collapse}html.cfr-on .cfr-table :is(th,td){padding:10px 12px 10px 0;border-bottom:1px solid var(--front-line);text-align:right;font-weight:400;font-variant-numeric:tabular-nums}html.cfr-on .cfr-table thead th{color:var(--text-strong);font-weight:600}html.cfr-on .cfr-table :is(th,td):first-child{width:36%;text-align:left}html.cfr-on .cfr-table td:nth-child(2){color:var(--text-strong);font-weight:600}html.cfr-on .cfr-table .cfr-w{font-weight:600}",
    F + ".cfr-fold .cfr-note{padding:12px 0 6px}",
    /* on view: the first picture is large with two beside it, and the rest hang in rows of two or three (hangs, below). A name and its
       line stand over their picture, on a row they share with the names beside them, so the pictures of a row start at one height */
    F + ".cfr-wall{padding:52px 0 26px}" + F + ".cfr-hang{display:grid;grid-template-columns:repeat(12,1fr);gap:0 clamp(22px,3vw,44px);margin-top:14px}" + F + ".cfr-unseen{visibility:hidden}",
    F + ".cfr-hang figure{position:relative;grid-column:span 4;grid-row:span 2;display:grid;grid-template-rows:subgrid;padding-bottom:34px}" + F + ".cfr-hang .cfr-half{grid-column:span 6}" + F + ".cfr-hang .cfr-side{grid-column:span 5}" + F + ".cfr-hang .cfr-large{grid-column:span 7}" + F + ".cfr-hang .cfr-large:nth-last-child(n+3){grid-row:span 4}" + F + ".cfr-hang .cfr-wide{grid-column:1/-1}",
    F + ".cfr-pic{display:block;position:relative;isolation:isolate;aspect-ratio:16/9.4;overflow:hidden;box-shadow:0 2px 3px " + mix("--front-halo", 18) + ",0 16px 32px " + mix("--front-halo", 16) + "}" + F + ".cfr-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:0 0;transition:transform .5s}" + F + ".cfr-hang figcaption:hover~* img{transform:scale(1.015)}",
    /* the large picture is as tall as the two beside it, whatever their captions run to; these shapes cut no line of words in two */
    F + ".cfr-half .cfr-pic{aspect-ratio:2.16}" + F + ":is(.cfr-side,.cfr-wide) .cfr-pic{aspect-ratio:2.3}" + F + ".cfr-side:nth-child(2):last-child .cfr-pic{aspect-ratio:1.6}" + F + ".cfr-large .cfr-pic{flex:1 1 0;aspect-ratio:auto}",
    /* a view with no picture hangs as a plate: the sky, deep enough for white words, with the view's name on it */
    F + ".cfr-plate{container-type:inline-size;z-index:0}" + F + ".cfr-plate .cfr-veil{background:" + sky([["0", 0], ["100%", 1]]) + "}" + F + ".cfr-plate :is(.cfr-beam,.cfr-warm){opacity:.7}" + F + ".cfr-plate .cfr-sky>img{inset:auto;left:-24cqw;top:-26cqw;width:84cqw;height:84cqw}" + F + ".cfr-plate b{position:absolute;left:5.5cqw;right:5.5cqw;bottom:4.5cqw;color:var(--on-seal-blue);font:600 clamp(1.5rem,7cqw,3.25rem)/1.15 var(--cfr-show)}",
    F + ".cfr-hang figure>:last-child{grid-row:2/-1}" + F + ".cfr-hang figcaption{padding:0 0 12px;color:var(--text-muted);font-size:1rem}html.cfr-on .cfr-hang figcaption .cfr-w{display:block;width:fit-content;font:600 1.375rem/1.2 var(--cfr-show)}",
    /* the picture is part of the name's link, which lies over it; what stands under a picture stays outside */
    F + ".cfr-hang figcaption .cfr-w::after{content:'';position:absolute;inset:0;z-index:1}" + F + ".cfr-hang figcaption:has(.cfr-w:focus-visible)+.cfr-pic," + F + ".cfr-hang figcaption:has(.cfr-w:focus-visible)+.cfr-shows .cfr-pic{outline:3px solid var(--cobalt);outline-offset:3px}",
    /* a card that turns: the next picture comes up over the last one, and the words under it change as the week's do. Each picture is a
       page that runs on, so its foot fades into the page's white, and no line of words is cut in two at any width */
    F + ".cfr-shows{display:flex;flex-direction:column;min-height:0}" + F + ".cfr-shows .cfr-pic img{opacity:0;transition:opacity 0s 1.4s,transform .5s}" + F + ".cfr-shows .cfr-pic .cfr-now{z-index:1;opacity:1;transition:opacity 1.4s,transform .5s}" +
      F + ".cfr-shows .cfr-pic::after{content:'';position:absolute;inset:auto 0 0;z-index:2;height:15%;background:linear-gradient(to top,var(--on-seal-blue) 22%," + mix("--on-seal-blue", 0) + ")}",
    F + ".cfr-feat{position:relative;z-index:2;display:flex;flex-wrap:wrap;gap:0 20px;padding-top:10px;font:400 1rem/1.6 var(--cfr-text)}" + F + ".cfr-eg{display:flex;flex-wrap:wrap;flex:999 1 auto;gap:0 7px}" + F + ".cfr-egs{display:grid;font-weight:600}" +
      F + ".cfr-egs .cfr-w{grid-area:1/1;justify-self:start;opacity:0;visibility:hidden;transition:opacity .35s,visibility 0s .35s}" + F + ".cfr-egs .cfr-now{opacity:1;visibility:visible;transition:opacity .45s .35s}" + F + ".cfr-feat .cfr-turns{flex:1 0 auto;margin:0;font-size:1rem}" + F + ".cfr-feat .cfr-turns :last-child{margin-left:auto}",
    /* CPL Analytics keeps its own look, on the same edges as the parts above it */
    F + "#cplAnalyticsWrapper :is(.kpi-section-header,.cpl-analytics-body){padding-left:var(--cfr-edge);padding-right:var(--cfr-edge)}",
    /* the changes in CPL Analytics are written at six tenths of their ink, which is too faint on plain paper */
    F + "#cplAnalyticsWrapper td span[style*=opacity]{opacity:.8!important}",
    F + ".cfr-below{padding:0 var(--cfr-edge) 30px}html.cfr-on #kpiSectionWrapper:not(.cfr-open){display:none}html.cfr-on #kpiSectionWrapper>.kpi-section-header{display:none}",
    /* the foot of every view; its color runs on to the bottom of the window under a short one */
    F + ".cfr-foot{padding:34px var(--cfr-edge) 40px;background:var(--seal-blue);color:var(--on-seal-blue);font:400 1rem/1.5 var(--cfr-text);box-shadow:0 0 0 100vmax var(--seal-blue);clip-path:inset(0 0 -100vmax)}html.cfr-on .cfr-foot p{order:0;max-width:var(--cpl-measure,none);margin:0;padding:0;color:var(--front-soft);font:inherit;text-align:left}html.cfr-on .cfr-foot p+p{margin-top:8px}html.cfr-on .cfr-foot p:first-child{color:var(--on-seal-blue)}",
    /* where Sierra's button stands, the foot leaves it room below the last line, and the button keeps an edge on the blue */
    "html.cfr-on.sbar-chip-on .cfr-foot{padding-bottom:calc(var(--cfr-dock,0px) + 80px)}" + F + ".sbar-chip{border:1px solid " + mix("--on-seal-blue", 45) + "}",
    F + ".cfr-dock{display:none}",
    /* one column, and the four words a thumb can reach */
    "@media(max-width:900px){" + [
      /* the week stands under the figures, and the band is taller by its room, so the range below keeps its own height */
      "html.cfr-on[data-cfr-week]{--cfr-room:10.25rem}html.cfr-on[data-cfr-week='1']{--cfr-room:8.125rem}html.cfr-on[data-cfr-week=''] .header>.cfr-lead{margin-bottom:var(--cfr-room)!important}" + F + ".cfr-week{margin:0 var(--cfr-edge);padding:18px 0 14px}",
      H + "{height:calc(760px + var(--cfr-room,0px))}" + IN + ".header{min-height:0;height:140px;padding-bottom:0}",
      F + ":is(.cfr-menu,.cfr-bar>.cfr-w)," + IN + ".cfr-shelf{display:none}" + F + ".cfr-range{top:calc(66px + var(--cfr-room,0px))}" + IN + ".cfr-range{height:70px}",
      F + ".cfr-warm{left:-38px;top:-26px}" + F + ".cfr-veil{background:" + sky([["0", 0], ["12%", 0], ["46%", 1], ["66%", 2], ["82%", 3], ["100%", 4]]) + "}" + IN + ".cfr-veil{background:" + sky([["0", 0], ["40%", 0], ["100%", 2]]) + "}",
      F + ".cfr-lead{grid-template-columns:1fr;gap:16px;width:auto;padding:18px var(--cfr-edge) 0}" + F + ".cfr-lead .cfr-lg{display:none}",
      F + ".cfr-fig{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:14px}" + F + ".cfr-big{font-size:2.625rem}" + F + ".cfr-say{margin:0;font-size:1.03125rem}" + F + ":is(.cfr-way,.cfr-to,.cfr-under){grid-column:1/-1}" + F + ".cfr-way{margin:9px 0 7px!important}" + F + ":is(.cfr-to,.cfr-per){font-size:.9375rem}" + F + ".cfr-under{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 14px}" + F + ".cfr-per{position:static}" + F + ".cfr-yr{margin-top:0!important}",
      F + ".cfr-panel{position:fixed;top:0;bottom:0;z-index:20;max-height:none;padding:22px var(--cfr-edge) 90px}" + F + ".cfr-panel .cfr-close{display:block;float:right;margin-left:20px;font-weight:600}" + F + ".cfr-panel :is(.cfr-site,.cfr-more){display:block;margin:0 0 18px;font-weight:600}",
      F + ".cfr-figs{grid-template-columns:1fr 1fr}" + F + ".cfr-also{flex-direction:column}",
      F + ".cfr-hang .cfr-side{grid-column:span 6}" + F + ".cfr-hang :is(.cfr-large,.cfr-side:nth-child(2):last-child){grid-column:1/-1}" + F + ".cfr-hang .cfr-large:nth-child(n){grid-row:span 2}" + F + ".cfr-hang figure:nth-child(n) .cfr-pic{flex:none;aspect-ratio:16/9.4}",
      F + ".cfr-dock{position:fixed;left:0;right:0;bottom:0;z-index:151;display:flex;justify-content:space-around;padding:6px 0 calc(6px + env(safe-area-inset-bottom));border-top:1px solid var(--front-line);background:var(--surface-opaque)}" + F + ".cfr-dock .cfr-w{padding:11px 14px;font:600 1.0625rem/1.5 var(--cfr-text)}",
      F + ".cfr-foot{padding-bottom:92px}html.cfr-on.cfr-up .cfr-dock{z-index:9501}",
      /* what the views themselves keep at the foot of the window stands on the four words, never under them */
      "html.cfr-on{--cfr-dock:calc(61px + env(safe-area-inset-bottom,0px));scroll-padding-bottom:calc(var(--cfr-dock) + 14px)}html.cfr-on.sbar-chip-on{scroll-padding-bottom:calc(var(--cfr-dock) + 76px)}",
      F + ":is(.cdd-panel,.cmf-cview,.ccl-move,.cplpw-gbar-host,.lib-bbar,.lib-fbar,#tab-csm-workspace .drawer){bottom:var(--cfr-dock)!important}",
      F + ":is(.sbar-chip,.cst-pop,.cplpw-assist-toast){bottom:calc(var(--cfr-dock) + 14px)!important}"
    ].join("") + "}",
    "@media(max-width:700px){" + F + ".cfr-hang figure:nth-child(n){grid-column:1/-1}}",
    "@media(max-width:560px){html.cfr-on[data-cfr-week]{--cfr-room:12rem}html.cfr-on[data-cfr-week='1']{--cfr-room:9.875rem}" + F + ".cfr-table :is(th,td){padding-right:6px;font-size:.9375rem;overflow-wrap:anywhere}" + F + ".cfr-table :is(th,td):first-child{width:32%}}",
    "@media(max-width:400px){" + F + ".cfr-figs{column-gap:18px}" + F + ".cfr-dock .cfr-w{padding:11px 6px}}",
    "@media(prefers-reduced-motion:reduce){" + F + ":is(.cfr-ridge,.cfr-rise,.cfr-tag,.cfr-lines p,.cfr-egs .cfr-w,.cfr-pic img){transition:none!important}}",
    /* a view with a header of its own (BARE). A phone's words still open COBI's panels over it; the search box is off the page, so its word is too */
    F + ".cfr-over,html.cfr-on[data-cfr-bare] :is(.header>:not(.cobi-brand,.cfr-over,.cfr-nav),.cfr-menu,.cfr-dock [data-cfr-search]){display:none}html.cfr-on.cfr-up[data-cfr-bare] .header{display:block;height:0;min-height:0;padding:0}",
    /* the one row over a view's own band. The header is an ordinary blue block here, so the band, which comes after it, slides up over its
       blue, and the words stand on both: the light in the band's corner falls behind them and no edge shows. The wash keeps the way back
       clear of that light, as on CPL Pathways */
    "html.cfr-on[data-cfr-bare=row]{--cfr-row:48px}" + ROW + ".header{--cfr-edge:32px;display:block;position:static;isolation:auto;height:auto;min-height:var(--cfr-row);padding:0;background:var(--seal-blue)!important}",
    ROW + ":is(.cfr-over,.cfr-nav){position:relative;z-index:150}html.cfr-on.cfr-up" + ROW.slice(11) + ":is(.cfr-over,.cfr-nav){z-index:9500}" + ROW + ".cfr-panel{top:0}",
    ROW + ".cfr-over{display:flex;align-items:center;gap:0 28px;padding:12px var(--cfr-edge);color:var(--on-seal-blue);font:600 1rem/1.5 var(--cfr-text)}" + ROW + ".cfr-over .cfr-w{color:inherit}" + ROW + ".cfr-over>.cfr-w{flex:none}" + ROW + ".cfr-over :focus-visible{outline-color:var(--on-seal-blue)}",
    ROW + ".cfr-over nav{min-width:0;margin:0 auto 0 -12px;padding:0 12px;border-radius:13px;background:" + mix("--seal-blue", 38) + "}" + ROW + ".cfr-over ol{display:flex;flex-wrap:wrap;gap:0 8px;margin:0;padding:0;list-style:none}" + ROW + ".cfr-over li{display:flex;gap:8px;min-width:0;overflow-wrap:anywhere}" + ROW + ".cfr-over li+li::before{content:'/';font-weight:400}",
    "@media(max-width:900px){" + ROW + ".header{--cfr-edge:16px}" + ROW + ".cfr-over>.cfr-me{display:none}}@media print{html.cfr-on{--cfr-row:0px!important}" + ROW + ".header{display:none}}",
    /* on paper the band keeps its blue, or the white words and the logo would be lost; and the week is there in full */
    "@media print{" + H + "{display:flow-root;height:auto;min-height:0;padding:0 0 12px;-webkit-print-color-adjust:exact;print-color-adjust:exact}" + F + ":is(.cfr-range,.cfr-menu,.cfr-shelf,.cfr-panel,.cfr-dock,.cfr-skip,.cfr-more,.cfr-yr,.cfr-turns,.cfr-cap,.cfr-wall,.cfr-bar>.cfr-me,.cfr-bar #cobiQsSlot){display:none!important}" + F + ".cfr-per{position:static}" + F + ".cfr-veil{background:" + sky([["0", 0], ["100%", 2]]) + "}" + F + ".cfr-week{min-height:0;padding-bottom:0}" + F + ".cfr-lines{display:block;font-size:1.25rem}" + F + ".cfr-lines p{margin-bottom:6px;opacity:1;visibility:visible}}"
  ].join("\n");
  var sheet = document.createElement("style");
  sheet.id = "cobi-front-css";
  sheet.textContent = CSS;
  document.head.appendChild(sheet);
  root.classList.add("cfr-on");
  /* the view an address opens; #collect is an older address of College Collections (FOLDED in tabs.js) */
  function tabOf(hash, plain) { var t = (hash || "").replace(/^#/, "").split("/")[0]; return t === "collect" ? "commons" : t || (plain ? "" : "dashboard"); }
  /* COBI's header leaves the page, or leaves its one row, or stands whole */
  function undress(tab) { if (BARE[tab]) root.setAttribute("data-cfr-bare", BARE[tab] === true ? "" : "row"); else root.removeAttribute("data-cfr-bare"); }
  /* the band's height is settled before anything paints: a tall one for Today, a short one for a view */
  (function () {
    var tab = tabOf(location.hash, true), site = /[?&]org=([^&#]+)/.exec(location.search);
    try { site = site ? decodeURIComponent(site[1]).toLowerCase() : localStorage.getItem("cplOrg.v1"); } catch (e) { site = null; }
    root.setAttribute("data-cfr-state", (tab ? tab === "dashboard" : !site || site === "cpl") ? "home" : "inside");
    undress(tab);
  })();
  var skylines = get("cobi_front/ridges.json");
  skylines.catch(function () { /* the sky stands without them; draw() is never called */ });
  /* The week's sentences, asked for at once where the page opens on Today. On a narrow window they stand under the figures, so the
     band keeps their room from the first paint, and only a week without news, or without its file, gives it back. */
  var weekRead = null;
  function readWeek() {
    if (weekRead) return weekRead;
    root.setAttribute("data-cfr-week", "");
    return weekRead = get("kb/status/front_week.json").then(function (w) { return w && w.since ? weekLines(w) : []; }).catch(function () { return []; }).then(function (lines) {
      if (lines.length && !FRONT.failed) root.setAttribute("data-cfr-week", lines.length); else root.removeAttribute("data-cfr-week");
      return lines;
    });
  }
  if (root.getAttribute("data-cfr-state") === "home") readWeek();

  /* ---------- the menu, read from the old one ---------- */
  var LINES = {
    "activities-projects": "The year’s activities and the projects under them",
    "workplan-goals": "Each goal, its measure and its progress",
    "raci": "Leads, helpers and sign-offs",
    "annual-report": "The year told in figures and stories",
    "public-funding": "The public page: awards, measures and questions",
    "implementation-funding": "Each college’s award and the measures behind it",
    "csm-workspace": "Colleges to write to next, with the letter ready",
    "contracts": "Agreements, dates and deliverables",
    "budget": "The funding plan, expenditure and personnel",
    "vision-2030": "CPL beside the system’s goals",
    "military-partnerships": "Veterans, bases and the Veteran Sprint",
    "nc-learning-partners": "Training that leads to college credit",
    "gr-priorities": "Bills and budget asks to watch",
    "cpl-news": "Coverage from the colleges and the state",
    "commons": "Programs, courses, exhibits and credentials from every college",
    "skyview": "Every course in the state, drawn as one sky",
    "cpl-pathways": "The path from work and training to a degree",
    "program-requirements": "Each program’s courses, read from its catalog",
    "coci-lookup": "Every course and program on file with the state",
    "exhibits": "Rules, requests and recommendations",
    "exhibit-adoption": "Exhibits and the colleges that use them",
    "tmc-builder": "Transfer model curricula, course by course",
    "cip-crosswalk": "Program codes side by side",
    "map-data-quality": "Records worth a second look",
    "map-export": "Credentials to download, in MAP’s format",
    "pipeline": "A course’s way to a shared ID",
    "our-process": "The steps behind the reference data",
    "college-briefing": "One college’s page, ready for a meeting",
    "college-identity": "Names, logos and leaders",
    "map-queue": "Requests waiting for the team",
    "map-users": "People with an account, by college",
    "library": "Decks, films and briefs, drafts included",
    "cpl-stories": "Students in their own words",
    "letters": "Drafts for a person to send",
    "sierra-training": "Sierra’s knowledge and answers",
    "first-light": "The paintings, and the next ones",
    "memory": "Decisions and facts on file",
    "governance": "Decisions and the people who make them",
    "team-phrases": "Shared sign-in for the team",
    "admin": "Settings for the site",
    "fact-sheet": "One page for a board or a legislator",
    "sierra": "A plain question, answered",
    "public-library": "Guides, films and briefs for the field",
    "credential-catalog": "Credentials that earn college credit",
    "adult-ed-starting-points": "Adult school courses with credit in reach"
  };
  /* A word or two is enough across the top for the long group names; any other name Admin gives a group shows as it is. */
  var WORDS = { "Strategy & Impact": "Strategy", "Reference & Curation": "Reference", "Sierra & Team Tools": "Team tools", "MAP Team Tools": "Team tools" };
  /* The old menu keeps some views above its groups. Each opens from the group it belongs with; one not named here is under More. */
  var BELONGS = { "cpl-pathways": "reference", "map-export": "reference", "nc-learning-partners": "strategy", "gr-priorities": "strategy", "college-briefing": "sierra", "college-identity": "sierra", "map-queue": "sierra", "memory": "sierra", "admin": "sierra" };
  var NAMED = { reference: "Reference", strategy: "Strategy", sierra: "Team tools" };

  function onMenu(b) { return b.getAttribute("data-nav-hidden") !== "1" && b.getAttribute("data-org-hidden") !== "1" && b.style.display !== "none"; }
  function text(n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : ""; }
  function readItem(b) {
    var tab = b.getAttribute("data-tab"), key = tab || b.getAttribute("data-nav-link") || "";
    return { key: key, tab: tab || "", name: text(b), line: LINES[key] || "", href: tab ? "#" + tab : b.getAttribute("href") || "", target: tab ? "" : b.getAttribute("target") || "", rel: b.getAttribute("rel") || "" };
  }
  function readMenu() {
    var nav = $("nav.cpl-tabs"), out = { today: false, groups: [] }, by = {}, loose = [];
    function group(id, word) {
      var same = by[id] || out.groups.filter(function (g) { return g.word === word; })[0];
      if (!same) out.groups.push(same = { id: id, word: word, items: [] });
      return (by[id] = same);
    }
    if (!nav) return out;
    Array.prototype.forEach.call(nav.children, function (c) {
      if (c.classList.contains("cpl-nav-group")) {
        var word = text($(".cpl-nav-group-head span", c)), g = group(c.getAttribute("data-nav-group") || word, WORDS[word] || word);
        $$(".cpl-tab", c).filter(onMenu).forEach(function (b) { g.items.push(readItem(b)); });
      } else if (c.classList.contains("cpl-tab") && onMenu(c)) {
        if (c.getAttribute("data-tab") === "dashboard") out.today = true; else loose.push(readItem(c));
      }
    });
    loose.forEach(function (v) { var id = BELONGS[v.key]; (by[id] || group(id || "more", NAMED[id] || "More")).items.push(v); });
    out.groups = out.groups.filter(function (g) { return g.items.length; });
    return out;
  }
  var menu = { today: false, groups: [] };
  function views() { return menu.groups.reduce(function (a, g) { return a.concat(g.items.map(function (v) { return { view: v, group: g }; })); }, []); }
  function viewOf(key) { return views().filter(function (x) { return x.view.key === key; })[0] || null; }
  function link(v, cls, inside, told) {
    return '<a class="cfr-w' + (cls ? " " + cls : "") + '" href="' + esc(v.href) + '"' + (told ? ' title="' + esc(told) + '"' : "") + (v.tab ? ' data-cfr-tab="' + esc(v.tab) + '"' : (v.target ? ' target="' + esc(v.target) + '"' : "") + (v.rel ? ' rel="' + esc(v.rel) + '"' : "")) +
      ">" + (inside || esc(v.name)) + (v.target === "_blank" ? '<span class="cfr-vh"> (opens in a new tab)</span>' : "") + "</a>";
  }
  function groupList(g) {
    return '<div class="cfr-group"><h2>' + esc(g.word) + "</h2><ul>" + g.items.map(function (v) { return "<li>" + link(v, "", "", v.line) + "</li>"; }).join("") + "</ul></div>";
  }

  /* ---------- what stands in the band ---------- */
  var band, main, pane, bar, over, nav, shelf, here, lead, how, range, panels = {}, dock, foot;
  function word(open, label, cls) { return '<button type="button" class="cfr-w' + (cls ? " " + cls : "") + '" data-cfr-open="' + esc(open) + '" aria-expanded="false" aria-controls="cfr-panel-' + (/^(site|me|links|week)$/.test(open) ? open : "views") + '">' + label + "</button>"; }
  function choice(k, label, on) { return '<button type="button" class="cfr-w" data-cfr-how="' + k + '" data-word="' + label + '" aria-pressed="' + !!on + '">' + label + "</button>"; }
  function panel(id, title) {
    var p = make('<div class="cfr-panel" id="cfr-panel-' + id + '" role="region" aria-label="' + title + '" hidden><button type="button" class="cfr-w cfr-close" data-cfr-close>Close</button>' + (id === "views" ? word("site", "", "cfr-site") + word("links", "Resource Links", "cfr-more") : "") + '<div class="cfr-in"></div></div>');
    panels[id] = p;
    return p;
  }
  /* The still and the front both draw these two. decoding="sync": a picture shows in the same moment as the words beside it. */
  var SKY = '<div class="cfr-sky" aria-hidden="true"><div class="cfr-veil"></div><div class="cfr-beam"></div><div class="cfr-warm"></div><img src="commons_seal.svg" alt="" decoding="sync"></div>';
  var LOGO = '<img src="cobi_front/cobi_logo_on_blue.svg" alt="" width="94" height="34" decoding="sync">';
  function build() {
    band = $(".header"); main = $("main.cpl-main"); pane = $("#tab-dashboard");
    if (!band || !main || !pane || !$("nav.cpl-tabs")) throw new Error("the page has no header, menu or views to stand on");
    band.appendChild(make(SKY));
    bar = band.appendChild(make('<div class="cfr-bar"><a class="cfr-mark" href="#" data-cfr-home aria-label="COBI, today">' + LOGO + "</a>" + word("site", "", "cfr-site") + word("me", "", "cfr-me") + "</div>"));
    over = band.appendChild(make('<div class="cfr-over"><nav aria-label="The way here"><ol></ol></nav>' + word("links", "Resource Links") + word("me", "", "cfr-me") + "</div>"));
    var wrap = band.appendChild(make('<div class="cfr-nav"></div>'));
    nav = wrap.appendChild(make('<nav class="cfr-menu" aria-label="Main"></nav>'));
    wrap.appendChild(panel("views", "Views")); wrap.appendChild(panel("site", "Sites")); wrap.appendChild(panel("me", "Your account")); wrap.appendChild(panel("links", "Resource Links"));
    shelf = band.appendChild(make('<nav class="cfr-shelf" aria-label="Views beside this one"></nav>'));
    lead = band.appendChild(make('<div class="cfr-lead"></div>'));
    how = band.appendChild(make('<div class="cfr-how" hidden>' + choice("names", "College names") + '<div role="group" aria-label="Show colleges as">' + choice("mountains", "Mountains", true) + choice("bars", "Bars") + "</div></div>"));
    range = band.appendChild(make('<div class="cfr-range" role="slider" tabindex="0" aria-label="Colleges, north to south" aria-valuemin="1" aria-valuemax="1" aria-valuenow="1" aria-valuetext="Arrow keys walk from north to south" hidden><svg aria-hidden="true"></svg><div class="cfr-tags"></div></div>'));
    here = main.insertBefore(make('<nav class="cfr cfr-here" aria-label="On this page"></nav>'), main.firstChild);
    foot = make('<footer class="cfr cfr-foot"><p>Every figure here begins with a college’s CPL team, its evaluators and its faculty.</p><p>' + (data().data_as_of ? "Figures of " + esc(data().data_as_of) + ". " : "") + 'Published by the California Community Colleges Chancellor’s Office.</p><p>Skylines drawn from U.S. Geological Survey elevation data.</p></footer>');
    var layout = main.closest(".cpl-layout") || main;
    layout.parentNode.insertBefore(foot, layout.nextSibling);
    dock = make('<nav class="cfr cfr-dock" aria-label="Shortcuts">' + '<a class="cfr-w" href="#" data-cfr-home>Today</a>' + word("all", "Views") + '<button type="button" class="cfr-w" data-cfr-search>Search</button>' + word("me", "Account") + "</nav>");
    foot.parentNode.insertBefore(dock, foot.nextSibling);
    document.body.insertBefore(make('<a class="cfr-skip" href="#main" data-cfr-skip>Skip to the page</a>'), document.body.firstChild);
    if (!main.hasAttribute("tabindex")) { main.setAttribute("tabindex", "-1"); undo.push(function () { main.removeAttribute("tabindex"); }); }
  }

  /* The live controls, moved and never copied, each with a line on what it does. Every change to what was here before is
     written down with its opposite, so that a failure can put all of it back. */
  var undo = [];
  function move(node, to, before) {
    if (!node) return;
    var from = node.parentNode, next = node.nextSibling;
    undo.push(function () { if (from) from.insertBefore(node, next && next.parentNode === from ? next : null); });
    to.insertBefore(node, before || null);
  }
  function reword(node, prop, words) {
    if (!node) return;
    var was = node[prop];
    undo.push(function () { node[prop] = was; });
    node[prop] = words;
  }
  function putBack() {
    while (undo.length) undo.pop()();
    $$(".cfr,.cfr-sky,.cfr-bar,.cfr-over,.cfr-nav,.cfr-shelf,.cfr-lead,.cfr-week,.cfr-how,.cfr-range,.cfr-skip").forEach(function (n) { n.remove(); });
    ["data-cfr-state", "data-cfr-bare", "data-cfr-year", "data-cfr-ridge", "data-cfr-look", "data-cfr-week"].forEach(function (n) { root.removeAttribute(n); });
    root.classList.remove("cfr-on", "cfr-ready", "cfr-up");
    if (!root.className) root.removeAttribute("class");
    root.style.removeProperty("--cfr-row");
    if (!root.style.length) root.removeAttribute("style");
    sheet.remove(); under.remove();
  }
  function moveControls() {
    var util = $(".cobi-utility", band), slot = $("#cobiQsSlot"), host = $(".cfr-in", panels.me);
    move(slot, bar, $(".cfr-me", bar));
    reword($("#qs-chat .qs-label"), "textContent", "Search views and colleges");
    reword($("#qs-input"), "placeholder", "Search views and colleges");
    host.innerHTML = '<h2 tabindex="-1">Your account</h2>';
    if (util) {
      move(util, host);
      [".cobi-ident", ".cobi-theme", "#cobiPaintingLink", ".cobi-about", "#refreshBtn"].forEach(function (c) {
        var node = $(c, util);
        if (!node) return;
        var row = util.insertBefore(make('<div class="cfr cfr-row"></div>'), $(".last-updated", util));
        move(node, row);
      });
      reword($("#cobiAboutBtn", util), "textContent", "About COBI");
      reword($("#refreshBtn", util), "textContent", "Refresh figures");
      reword($("#refreshBtn", util), "title", "Reads the figures from the MAP platform again");
    }
    move($(".cobi-alpha-note", band), foot);
  }

  /* ---------- the words that change: the menu, the site, the account ---------- */
  var drawn = "";
  function drawMenu() {
    var m = readMenu(), was = document.activeElement, now = JSON.stringify(m);
    if (now === drawn) return;
    drawn = now; menu = m;
    var held = nav.contains(was) ? was.getAttribute("data-cfr-open") || "today" : null;
    nav.innerHTML = (m.today ? '<a class="cfr-w" href="#dashboard" data-cfr-tab="dashboard">Today</a>' : "") + m.groups.map(function (g) { return word(g.id, esc(g.word)); }).join("") + word("links", "Resource Links", "cfr-all") + word("all", "All views");
    if (held) { var again = held === "today" ? $("a", nav) : $('[data-cfr-open="' + held + '"]', nav); if (again) again.focus(); }
    $$("[data-cfr-home]", dock).forEach(function (a) { a.hidden = !m.today; });
    if (openKey && !/^(me|site|links|week)$/.test(openKey)) fill(openKey);
    mark();
    /* a figure and a picture link only to a view this menu holds */
    drawAlso(); drawWall(); drawWay();
    if (filled) drawFigures();
  }
  function drawWords() {
    var O = window.CPL_ORGS, site = O && O.current ? O.current() : null, I = window.COBI_IDENTITY;
    var name = site ? site.full || site.label : "Credit for Prior Learning Initiative", who = I && I.greeting ? I.greeting().short : "Account";
    $$(".cfr-site", band).forEach(function (s) { if (s.textContent !== name) s.textContent = name; });
    $$(".cfr-me", band).forEach(function (a) { if (a.textContent !== who) a.textContent = who; });
  }
  /* the rule the site filter itself uses: where Admin has said which sites hold a view, that wins over the code */
  function holds(site, b) {
    var key = b.getAttribute("data-tab"), N = window.CPL_NAV_OVERLAY, set = N && N.orgsFor ? N.orgsFor(key) : null;
    return b.getAttribute("data-nav-hidden") !== "1" && (set ? set.indexOf(site.id) : (site.tabs || []).indexOf(key)) >= 0;
  }
  function sites() {
    var O = window.CPL_ORGS, all = O && O.ORGS || [], cur = O && O.current ? O.current().id : "", old = $$("nav.cpl-tabs .cpl-tab[data-tab]");
    $(".cfr-in", panels.site).innerHTML = '<h2 tabindex="-1">Sites</h2><ul>' + all.filter(function (o) { return !o.unlisted || o.id === cur; }).map(function (o) {
      var has = o.tabs ? old.filter(function (b) { return holds(o, b); }).map(text) : [];
      return '<li><button type="button" class="cfr-w" data-cfr-site="' + esc(o.id) + '"' + (o.id === cur ? ' aria-current="true"' : "") + ">" + esc(o.full || o.label) + "</button><span>" + (o.id === cur ? "You are here" : has.length ? esc(list(has)) : "Every view") + "</span></li>";
    }).join("") + "</ul>";
  }

  /* Resource Links: What is CPL?, the common terms, and the public header's list (resource_links.js). */
  function links() {
    var L = window.CPL_LINKS, box = $(".cfr-in", panels.links);
    if (L || !tabs().loadScript) { box.innerHTML = '<h2 tabindex="-1">Resource Links</h2>' + (L ? "<ul>" + L.list("cfr-w") + "</ul>" : "<p>The list did not load. Reload to try again.</p>"); return; }
    box.innerHTML = '<h2 tabindex="-1">Resource Links</h2>';
    tabs().loadScript("resource_links.js", "CPL_LINKS", function () { if (window.CPL_LINKS && openKey === "links") { links(); $("h2", box).focus({ preventScroll: true }); } });
  }

  /* ---------- opening and closing ---------- */
  var openKey = null, opener = null;
  function fill(k) {
    var g = menu.groups.filter(function (x) { return x.id === k; });
    $(".cfr-in", panels.views).innerHTML = (k === "all" ? menu.groups : g).map(groupList).join("");
    var h = $("h2", panels.views);
    if (h) h.setAttribute("tabindex", "-1");
    $$('a[data-cfr-tab="' + current() + '"]', panels.views).forEach(function (a) { a.setAttribute("aria-current", "page"); });
  }
  function shut(back) {
    if (!openKey) return;
    var from = opener;
    Object.keys(panels).forEach(function (id) { panels[id].hidden = true; });
    root.classList.remove("cfr-up");
    $$("[data-cfr-open]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    openKey = null; opener = null;
    if (back && from && document.contains(from)) from.focus({ preventScroll: true });
    wind();
  }
  function open(k, by) {
    if (openKey === k) return shut(true);
    /* a panel opened from inside another goes back to the word that opened the first */
    var from = by && by.closest(".cfr-panel") ? opener : by, p = panels[k] || panels.views;
    shut(false);
    if (k === "site") sites(); else if (k === "links") links(); else if (!/^(me|week)$/.test(k)) fill(k);
    openKey = k; opener = from || null; wind();
    $$('[data-cfr-open="' + k + '"]').forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
    p.hidden = false; p.scrollTop = 0; root.classList.add("cfr-up");
    var h = $("h2", p);
    if (h) h.focus({ preventScroll: true });
    /* signed out, the sign-in is what the word promised: open it once this click is over, or the click closes it */
    if (k === "me") setTimeout(function () { var b = $(".cobi-ident-btn", p), I = window.COBI_IDENTITY; if (b && openKey === "me" && b.getAttribute("aria-expanded") !== "true" && I && I.greeting().tone === "none") b.click(); }, 0);
  }

  /* ---------- where the reader is ---------- */
  function current() { return (tabs().current && tabs().current()) || (location.hash || "").replace(/^#/, "").split("/")[0] || "dashboard"; }
  function home() { return root.getAttribute("data-cfr-state") === "home"; }
  function mark() {
    var tab = current(), at = viewOf(tab), g = at && at.group;
    $$(".cfr-w", nav).forEach(function (b) {
      var here = b.getAttribute("data-cfr-tab") ? tab === "dashboard" : !!g && b.getAttribute("data-cfr-open") === g.id;
      if (here) b.setAttribute("aria-current", b.tagName === "A" ? "page" : "true"); else b.removeAttribute("aria-current");
    });
    /* beside an open view, the others in its group; a view that is off the menu still shows by its own name */
    var old = $('nav.cpl-tabs .cpl-tab[data-tab="' + tab + '"]');
    shelf.innerHTML = tab === "dashboard" ? "" : (g ? g.items : old ? [readItem(old)] : []).map(function (v) { return link(v).replace("<a ", v.tab === tab ? '<a aria-current="page" ' : "<a "); }).join("");
    /* the parts of a long view, which the old menu listed under its name */
    var view = $('.cpl-tab-pane[data-tab="' + tab + '"]'), parts = [];
    try { parts = JSON.parse(view && view.getAttribute("data-sections") || "[]") || []; } catch (e) { parts = []; }
    here.innerHTML = tab === "dashboard" ? "" : parts.filter(function (s) { return document.getElementById(s.id); }).map(function (s) { return '<a class="cfr-w" href="#' + esc(tab + "/" + s.slug) + '" data-cfr-tab="' + esc(tab) + '" data-cfr-part="' + esc(s.slug) + '">' + esc(s.label) + "</a>"; }).join("");
  }
  /* where a visit to a view with its own header began: COBI's own page, then the view open before it, or the page of
     this site whose link was followed. Kept in memory for the visit; nothing is stored. A view under COBI's header starts the
     way again, and a view already on the way is gone back to, never added twice. */
  var steps = [];
  function step(tab) {
    var at = steps.map(function (v) { return v.tab; }).indexOf(tab), now = { tab: tab, hash: tabOf(location.hash) === tab ? location.hash || "#" + tab : "#" + tab };
    steps = BARE[tab] ? steps.slice(0, at < 0 ? steps.length : at).concat(now) : [now];
  }
  /* the place left inside a view, which its address may have reached without a word to anyone */
  function leave(hash) { var v = steps[steps.length - 1]; if (v && tabOf(hash) === v.tab) v.hash = hash; }
  function outside() {
    var from, here = new URL(".", location.href);
    try { from = new URL(document.referrer); } catch (e) { return null; }
    var rest = from.origin === here.origin && from.pathname.indexOf(here.pathname) === 0 ? from.pathname.slice(here.pathname.length) : "";
    if (!rest || /^(?:index|CPL_Dashboard)\.html$/.test(rest)) return null;
    var hit = views().filter(function (x) { return !x.view.tab && x.view.href && new URL(x.view.href, here).pathname.replace(/index\.html$/, "") === from.pathname.replace(/index\.html$/, ""); })[0];
    return hit ? [hit.view.name, from.href] : /^library\//.test(rest) ? ["CPL Library", new URL("library/", here).href] : null;
  }
  FRONT.begun = function () {
    var last = steps[steps.length - 1], seen = last && BARE[last.tab] ? steps[steps.length - 2] : last;
    var at = seen && viewOf(seen.tab), old = seen && $('nav.cpl-tabs .cpl-tab[data-tab="' + seen.tab + '"]');
    var before = !seen ? outside() : seen.tab === "dashboard" ? null : at ? [at.view.name, seen.hash] : old ? [readItem(old).name, seen.hash] : null;
    return [["COBI", "#dashboard"]].concat(before ? [before] : []);
  };
  /* the row's way back: where the visit began, then the view. The same words stay on the page under a finger or the keyboard */
  var wayDrawn = "";
  function drawWay() {
    var name = BARE[current()], now = typeof name === "string" ? FRONT.begun().map(function (t) { return '<li><a class="cfr-w" href="' + esc(t[1]) + '" data-cfr-way>' + esc(t[0]) + "</a></li>"; }).join("") + '<li><span aria-current="page">' + esc(name) + "</span></li>" : wayDrawn;
    if (now !== wayDrawn) $("ol", over).innerHTML = wayDrawn = now;
  }
  /* how high the row stands, for the band that slides up under it: more than one line where a phone breaks a long way back */
  function rowHigh() { var h = over.getBoundingClientRect().height; if (h) root.style.setProperty("--cfr-row", h.toFixed(2) + "px"); }
  function sync() {
    var tab = current(), was = home(), now = tab === "dashboard", bare = root.getAttribute("data-cfr-bare");
    step(tab); undress(tab);
    if (root.getAttribute("data-cfr-bare") !== bare) shut(false);   /* what stood open hung from a header that has changed */
    root.setAttribute("data-cfr-state", now ? "home" : "inside");
    range.setAttribute("tabindex", now ? "0" : "-1");
    if (now) range.removeAttribute("aria-hidden"); else range.setAttribute("aria-hidden", "true");
    mark(); drawWords(); drawWay(); rowHigh();
    if (now) { fillHome(); unfold((location.hash || "").replace(/^#/, "").split("/")[1]); }
    if (was !== now) { at = -1; drawRange(); }
    if (!now) turns.forEach(function (t) { t.near = false; });
    wind();
  }
  function toMain() { main.focus({ preventScroll: true }); }
  function go(tab, part) {
    shut(false); leave(location.hash);
    var old = $('nav.cpl-tabs .cpl-tab[data-tab="' + tab + '"]');
    if (part && tabs().navigate) tabs().navigate(tab, part); else if (old) old.click(); else if (tabs().navigate) tabs().navigate(tab);
    if (part && tab === "dashboard") { var h = $("h2,#caTitle", document.getElementById((PARTS[part] || {}).id)); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); return; } }
    toMain();
  }
  function goHome() {
    var O = window.CPL_ORGS, site = O && O.current ? O.current() : null;
    go(menu.today || !site || !site.home ? "dashboard" : site.home);
  }

  /* ---------- the three figures ---------- */
  var LEAD = [
    { k: "s", kpi: "cumulative_students", card: "cplHeadcount", goal: "3.1", mark: "near", words: "Students served", to: "the goal for " },
    { k: "a", kpi: "eligible_units", card: "appliedUnits", goal: "3.2", mark: "mid", words: 'Units <span class="cfr-lg">of credit </span>applied', each: true, least: true, to: "at least, for the transcript goal" },
    { k: "t", kpi: "transcripted_units", card: "transcribedUnits", goal: "3.2", mark: "far", words: 'Units <span class="cfr-lg">of credit </span>transcribed', each: true, to: "the goal for " }
  ];
  /* the mark beside a figure is a small mountain, or a small bar as wide as its bar stands among the three; much is how far it has turned */
  function badge(k, much) {
    var w = { s: 2.5, a: 4, t: 5.5 }[k], bar = [[14 - w, 14], [14 - w, 1], [14, 1], [14 + w, 1], [14 + w, 14]];
    return "M" + [[1, 14], [9, 4], [12.5, 8], [17, 2], [27, 14]].map(function (at, j) { return at.map(function (v, q) { return +(v + (bar[j][q] - v) * much).toFixed(2); }).join(" "); }).join("L") + "Z";
  }
  function badges(much) { $$("[data-cfr-ridge]", lead).forEach(function (b) { $("path", b).setAttribute("d", badge(b.getAttribute("data-cfr-ridge"), much)); }); }
  /* a figure's name, with the color of its ridge */
  function named(f) { return '<svg viewBox="0 0 28 15" aria-hidden="true"><path d="' + badge(f.k, look.bars ? 1 : 0) + '" style="fill:var(--front-mark-' + f.mark + ');stroke:var(--on-seal-blue);stroke-width:1.1;stroke-linejoin:round"/></svg><span>' + f.words + "</span>"; }
  /* The workplan's own goal: the last year it is set for, read from the page. */
  function goal(id) {
    var g = (data().workplan_goals || []).filter(function (x) { return String(x.id) === id; })[0], n = g && g.goal && g.goal[g.goal.length - 1], y = g && g.years && /(\d\d)$/.exec(g.years[g.years.length - 1]);
    return n > 0 && y ? { n: n, year: 2000 + Number(y[1]) } : null;
  }
  /* the line under a figure: how far along its goal is, and the average for each student. What stands still while the page
     loads writes the same line unseen, with zeros for its figures, so it holds the same place however the line breaks */
  function toward(f, pct, n, year) { return pct + "% of " + (f.least ? "at least " : "") + n + " by " + year; }
  function beneath(line, each) {
    return line || each ? '<div class="cfr-under">' + (line ? '<p class="cfr-to">' + line + "</p> " : "") + (each ? '<p class="cfr-per">' + each + " per student</p>" : "") + "</div>" : "";
  }
  function drawLead(ahead) {
    var served = value(kpi(LEAD[0].kpi)), figs = LEAD.map(function (f) { var n = value(kpi(f.kpi)); return { f: f, n: n, goal: goal(f.goal), each: f.each ? per(n, served) : "" }; }).filter(function (x) { return x.n != null; });
    var years = figs.length && figs.every(function (x) { return x.goal; }) ? figs[0].goal.year : 0, held = lead.contains(document.activeElement);
    if (ahead && years) root.setAttribute("data-cfr-year", years); else { root.removeAttribute("data-cfr-year"); ahead = false; }
    lead.innerHTML = figs.map(function (x) {
      var f = x.f, pct = ahead ? 100 : x.goal ? Math.round(x.n / x.goal.n * 100) : 0, line = ahead ? f.to + (f.least ? "" : x.goal.year) : x.goal ? toward(f, pct, num(x.goal.n), x.goal.year) : "";
      return '<div class="cfr-fig"><p class="cfr-big">' + '<a class="cfr-w" href="#dashboard/colleges" data-cfr-tab="dashboard" data-cfr-part="colleges">' + num(ahead ? x.goal.n : x.n) + '<span class="cfr-vh"> ' + f.words.replace(/<[^>]+>/g, "").toLowerCase() + ", by college</span></a></p>" +
        '<button type="button" class="cfr-w cfr-say" data-cfr-ridge="' + f.k + '" aria-pressed="false">' + named(f) + "</button>" +
        (x.goal ? '<p class="cfr-way" style="--cfr-p:' + Math.min(100, pct) + '%"><i></i></p>' : "") + beneath(line, ahead ? "" : x.each) + "</div>";
    }).join("") + (years ? '<p class="cfr-yr"><button type="button" class="cfr-w" data-cfr-ahead="' + (ahead ? "" : "1") + '">' + (ahead ? "Back to today" : "See " + years) + "</button></p>" : "");
    ridge(null);
    if (L && (L.bars || L.names)) turn();   /* the words above have changed, and what stands under them makes room */
    if (held) { var b = $("[data-cfr-ahead]", lead); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------- what stands still while the page loads ----------
     The front can be drawn only once every script has arrived, which takes seconds on a slow line. Until then the sky, the
     logo and the three figures stand where it will draw them, the numbers read from the old cards. Nothing here acts. */
  var still = null, stillOver = false;
  function endStill() {
    stillOver = true;
    if (still) still.remove();
    still = null;
  }
  function drawStill() {
    if (stillOver) return;
    try {
      var top = $(".header"), cards = $("#kpiSectionWrapper"), row, figs = [];
      if (!still && top) still = top.appendChild(make('<div class="cfr-still" aria-hidden="true">' + SKY + '<div class="cfr-bar"><span class="cfr-mark">' + LOGO + '</span></div><div class="cfr-menu"><span class="cfr-w">&nbsp;</span></div><div class="cfr-lead"></div></div>'));
      /* a number is whole once the page has gone past it, and one that is not there is left out */
      if (still && cards) LEAD.forEach(function (f) {
        var at = $('[data-card-key="' + f.card + '"] .kpi-number', cards), n = at && at.nextElementSibling ? value(text(at)) : null;
        if (n != null) figs.push('<div class="cfr-fig"><p class="cfr-big">' + num(n) + '</p><div class="cfr-say">' + named(f) + '</div><p class="cfr-way"></p>' + beneath(toward(f, "00", "000,000", "0000"), f.each ? "0.0" : "") + "</div>");
      });
      row = still && $(".cfr-lead", still);
      if (row && row.children.length < figs.length) row.innerHTML = figs.join("");
      if (figs.length < LEAD.length) requestAnimationFrame(drawStill);
    } catch (e) { endStill(); }
  }

  /* ---------- the colleges: mountains from north to south, or bars by district ----------
     Each college stands on the skyline of a real summit. The controls by the range add every name, and lay the mountains out
     as one row of bars, the three of a college nested in one column as its three mountains stand behind each other. */
  var peaks = [], colleges = [], L = null, at = -1, ridgeOn = null, look = { bars: false, names: false };   /* the look lasts while the page is open */
  var CAPS = ["Each mountain is a college, north to south.", "Each column is a college, by district."];
  /* Each college's district by its full name. The rows on the page name some of them otherwise, so those stand in only until
     this list has come. */
  var DISTRICTS = "kb/reference/funding_college_map.json";
  function counted(v) { return typeof v === "number" && isFinite(v) && v > 0 ? v : null; }
  /* on the skyline a college keeps the whole place in its name: Napa Valley, never Napa. Only College and
     Community College are left out, and Los Angeles reads LA. */
  function nameOf(college) { return college.replace(/ (?:Community )?College$/, "").replace("Los Angeles", "LA"); }
  function readPeaks(file) {
    var by = {};
    (window.COLLEGE_ACTIVITY_DATA || []).forEach(function (r) { by[r.college] = r; });
    peaks = file.colleges.map(function (r) {
      var s = [], a = [], j;
      for (j = 0; j < r[4].length; j += 2) s.push(parseInt(r[4].substr(j, 2), 10));
      for (j = 0; j < r[5].length; j += 2) a.push([r[5][j] / 100, r[5][j + 1]]);
      return { name: r[1], feet: r[2], side: r[3], s: s, a: a, l: r[6] ? r[6].split("|") : null };
    });
    colleges = file.colleges.map(function (r) {
      var row = by[r[0]] || {}, thin = /^\s*</.test(String(row.students)) || (counted(row.students) || 10) < 10;
      /* a college with fewer than ten students stands at one small height, and its units are left out */
      return { name: r[0], short: nameOf(r[0]), district: row.district || "", thin: thin, s: thin ? 5 : counted(row.students), a: thin ? null : counted(row.eligible_units), t: thin ? null : counted(row.transcribed_units) };
    });
  }
  function readDistricts(file) {
    var by = {};
    file.rows.forEach(function (r) { by[r.map_college] = r.district; });
    colleges.forEach(function (c) { c.district = by[c.name] || c.district; });
    if (L && L.bars) turn();
  }
  function az(a, b) { return a.localeCompare(b, "en", { sensitivity: "base" }); }
  function most(k) { return Math.max.apply(null, colleges.map(function (c) { return c[k] || 0; })) || 1; }
  /* a mountain: 65 heights across, and the ridge that parts the lit side from the shade, with contour lines where it is tall enough */
  function stride(w) { return w < 22 ? 8 : w < 48 ? 4 : w < 110 ? 2 : 1; }
  function mountain(i, x, y, h, w, n, big) {
    var p = peaks[i], s = p.s, step = stride(w), q = [], j;
    function pt(u, v) { return (x + u * w).toFixed(1) + " " + (y - h * v / 99).toFixed(1); }
    for (j = 0; j <= 64; j += step) q.push(pt(j / 32 - 1, s[j]));
    var o = '<path d="M' + q.join("L") + 'Z" fill="url(#cfr-m' + n + ')"/>';
    if (h > big) {
      var lit = [], a = p.a.length > 3 ? p.a : [[0, 99], [0.05, 80], [-0.02, 60], [0.06, 38], [0.02, 18]];
      for (j = 32; j >= 0; j -= step) lit.push(pt(j / 32 - 1, s[j]));
      o += '<path d="M' + lit.join("L") + "L" + [[a[a.length - 1][0], 0]].concat(a.slice().reverse()).map(function (v) { return pt(v[0], v[1]); }).join("L") + 'Z" fill="url(#cfr-l' + n + ')"/>';
    }
    if (h > big * 0.62 && p.l) {
      var gap = h / 15, z = [], each = Math.max(1, Math.round(10.5 / gap)), k;
      var level = function (r, c) { var v = p.l[r].charCodeAt(c) - 35; return v >= 0 ? v / 88 * 99 : NaN; };
      var one = function (f) { var on = false; for (var c = 0; c < 33; c++) { var v = f(c); if (isNaN(v)) { on = false; continue; } z.push((on ? "L" : "M") + pt(c / 16 - 1, v)); on = true; } };
      var line = function (r) { one(function (c) { return level(r, c); }); }, between = function (r) { one(function (c) { return (level(r, c) + level(r + 1, c)) / 2; }); };
      for (k = each - 1; k < 14; k += each) line(k);
      if (gap > 13) for (k = 0; k < 13; k++) between(k);
      o += '<path class="cfr-tp" d="' + z.join("") + '"/>';
    }
    return o;
  }
  /* a ridge: its foot hides behind the nearer one, so every college stands on the same high ground */
  function ridgeOf(k, n, crest, foot, tall) {
    var W = L.W, H = L.H, X = L.X, base = crest - foot, top = most(k);
    var h = colleges.map(function (c) { return foot + 14 + Math.sqrt((c[k] || 0) / top) * H * tall; }), w = h.map(function (v) { return 14 + v * 0.62; });
    var order = h.map(function (v, i) { return i; }).sort(function (a, b) { return h[b] - h[a]; });
    return {
      k: k, h: h, w: w, base: base, order: order, ground: [H - base - 3, base + 6],
      at: function (x) { var top = 0; for (var i = 0; i < X.length; i++) { var u = (x - X[i]) / w[i]; if (u > -1 && u < 1) top = Math.max(top, h[i] * peaks[i].s[Math.round((u + 1) * 32)] / 99); } return base + top; },
      /* the same height as it is drawn, between the points that are drawn */
      rock: function (x) { var top = 0; X.forEach(function (c, i) { var u = ((x - c) / w[i] + 1) * 32, step = stride(w[i]), j = Math.floor(u / step) * step, s = peaks[i].s; if (u > 0 && u < 64) top = Math.max(top, h[i] * (s[j] + (s[j + step] - s[j]) * (u - j) / step) / 99); }); return base + top; },
      svg: function () { return '<g class="cfr-ridge cfr-ridge-' + k + '"><rect x="-2" y="' + (H - base - 3) + '" width="' + (W + 4) + '" height="' + (base + 6) + '" style="color:var(--front-' + ["", "near", "mid", "far"][n] + '-foot)"/>' + order.map(function (i) { return mountain(i, X[i], H - base, h[i], w[i], n, foot + H * 0.09); }).join("") + "</g>"; }
    };
  }
  /* One row of bars. In a college's column units transcribed stand at the back and widest, units applied before them, and
     students in front and narrowest, so each of the three shows whichever is taller. They share their foot and their middle.
     Both kinds of units have one scale, to be read against each other, and students have their own that reaches the same top.
     Nothing above zero disappears. Every edge is on a whole dot of the screen. Green and brown are about as light as each other,
     so a dark hairline parts the students from the units behind them, where a column has the dots for it. */
  function nest(base, tall) {
    var y = L.H - base, X = L.X, cells = Math.round(L.each * dots), odd = cells % 2, units = Math.max(most("a"), most("t")), hair = Math.max(1, Math.round(dots / 2)), line = Math.max(1, Math.round(dots)) / dots;
    /* the brown is midway between the other two, and wider by what the hairline takes of it */
    function fit(size, least) { return Math.max(least, Math.round((size - odd) / 2) * 2 + odd); }
    var s = fit(0.24 * cells, 2 - odd), t = fit(0.84 * cells, s + 4), a = Math.min(t - 2, fit((s + t) / 2 + hair, s + 2)), wide = { s: s, a: a, t: t }, high = {};
    ["s", "a", "t"].forEach(function (k) { high[k] = colleges.map(function (c) { return c[k] ? Math.max(Math.ceil(dots) / dots, dot(c[k] / (k === "s" ? most("s") : units) * tall)) : 0; }); });
    return ["s", "a", "t"].map(function (k, r) {
      var w = wide[k] / 2 / dots, h = high[k], gap = !r && a - s >= 2 * hair + 2 ? hair / dots : 0;
      return {
        k: k, h: h, w: h.map(function () { return w; }), base: base, order: h.map(function (v, i) { return i; }), ground: [y, line],
        at: function (x) { return base + Math.max.apply(null, [0].concat(h.filter(function (v, i) { return Math.abs(x - X[i]) <= w; }))); },
        svg: function () {
          return '<g class="cfr-ridge cfr-ridge-' + k + '">' + (gap ? '<path class="cfr-gap" d="' + h.map(function (v, i) { var up = Math.min(v + gap, Math.max(high.a[i], high.t[i])); return v && up ? column(X[i], w + gap, y, up) : ""; }).join("") + '"/>' : "") +
            h.map(function (v, i) { return '<path d="' + column(X[i], w, y, v) + '" fill="url(#cfr-m' + (r + 1) + ')"/>'; }).join("") + "</g>";
        }
      };
    });
  }
  function fine(v) { return +v.toFixed(3); }
  function column(x, w, y, h) { return "M" + fine(x - w) + " " + fine(y) + "V" + fine(y - h) + "H" + fine(x + w) + "V" + fine(y) + "Z"; }
  /* the outer edge of a college's three bars together, with a step where one rises above those behind it */
  function edge(i) {
    var x = L.X[i], y = L.H - L.all[0].base, up = 0, all = L.all.slice().reverse().map(function (l) { return [l.w[i] + 1, l.h[i]]; }), steps = all.filter(function (b) { var more = b[1] > up; up = Math.max(up, b[1]); return more; });
    if (!steps.length) steps = [all[0]];
    return "M" + fine(x - steps[0][0]) + " " + fine(y) + steps.map(function (b) { return "H" + fine(x - b[0]) + "V" + fine(y - b[1] - 1); }).join("") +
      steps.map(function (b, j) { return "H" + fine(x + b[0]) + "V" + fine(j ? y - steps[j - 1][1] - 1 : y); }).reverse().join("") + "Z";
  }

  var dots = 1;   /* the screen's dots in a pixel */
  function dot(v) { return Math.round(v * dots) / dots; }
  /* Where everything stands, for the look that is on. A name needs the ten pixels its letters are high, and on a narrow window
     every college has twelve. Where the window has less room, the range is wider than the window and swipes sideways inside its
     own box. A column of bars is a whole number of dots wide. */
  function layout() {
    fitWeek();
    var wide = range.clientWidth, n = colleges.length, today = home(), small = wide < 900, bars = today && look.bars, names = today && look.names, on = [bars && "bars", names && "names"].filter(Boolean).join(" ");
    dots = window.devicePixelRatio || 1;
    function each(w) { return bars ? Math.floor(w * 0.976 / n * dots) / dots : w * 0.976 / n; }
    var swipes = (bars || names) && small || names && each(wide) < 10, W = swipes ? Math.max(wide, Math.ceil(12 * n / 0.976)) : wide;
    range.classList.toggle("cfr-swipes", swipes);
    if (on) root.setAttribute("data-cfr-look", on); else root.removeAttribute("data-cfr-look");
    var H = range.clientHeight, order = colleges.map(function (c, i) { return i; });
    if (!W || !H) return (L = null);
    if (bars) order.sort(function (a, b) { return az(colleges[a].district, colleges[b].district) || az(colleges[a].name, colleges[b].name); });
    L = { W: W, H: H, wide: wide, small: small, swipes: swipes, bars: bars, names: names, order: order, X: [], each: each(W), sky: H * 0.36, lead: lead.offsetHeight };
    order.forEach(function (i, p) { L.X[i] = (bars ? dot((W - n * L.each) / 2) : W * 0.012) + L.each * (p + 0.5); });
    var z = !today ? 1.5 : small ? 0.74 : 1, words = today ? overhead() : [], long = lengths();
    function rise() { L.all = [ridgeOf("s", 1, 0, 0, 0.29 * z), ridgeOf("a", 2, H * 0.13 * z, H * 0.12 * z, 0.29 * z), ridgeOf("t", 3, H * 0.25 * z, H * 0.12 * z, 0.29 * z)]; }
    /* the foot of the lowest word above, from one point across to another; what swipes passes under all of them */
    function under(a, b) { return words.reduce(function (y, o) { return swipes || o[0] < b && o[1] > a ? Math.max(y, o[2]) : y; }, 0); }
    L.under = under;
    if (bars) {
      var top = Math.ceil(under(0, W) + 8), foot = H - dot(H - (names ? Math.max.apply(null, long) + 16 : 14));
      L.all = nest(foot, Math.max(24, dot(H - foot - top)));
      L.name = L.X.map(function () { return H - L.all[0].base + 7; });
      L.sky = top;
    } else {
      rise();
      /* a peak and the larger name it may carry keep clear of the words above. Where they would not, on a very narrow phone or
         with large letters, the whole range stands a little lower */
      while (today && !names && z > 0.45 && L.X.some(function (x, i) { return H - Math.max.apply(null, L.all.map(function (l) { return l.base + l.h[i]; })) - 31 < under(x - 44, x + 44); })) { z -= 0.04; rise(); }
      /* a name stands in clear sky, just above the rock under it. Where one would run into the words above, the whole range
         stands a little lower. */
      while (names) {
        L.name = L.X.map(function (x) { return H - 5 - Math.max.apply(null, [-6, -4, -2, 0, 2, 4, 6].map(function (d) { return Math.max.apply(null, L.all.map(function (l) { return l.rock(x + d); })); })); });
        var tops = L.name.map(function (y, i) { return y - long[i]; });
        L.sky = Math.min.apply(null, tops.concat(H * 0.36));
        if (z < 0.45 || tops.every(function (y, i) { return y >= under(L.X[i] - 6, L.X[i] + 6) + 6; })) break;
        z -= 0.04;
        rise();
      }
    }
    return L;
  }
  /* the words that stand over the range: where each starts and ends across, and its foot, from the range's own corner */
  function overhead() {
    var r = range.getBoundingClientRect();
    return $$(".cfr-fig,.cfr-per,.cfr-yr .cfr-w", lead).concat(week ? $$("h2,.cfr-lines,.cfr-turns .cfr-w", week) : [], $$(".cfr-w", how)).map(function (n) { var b = n.getBoundingClientRect(); return [b.left - r.left, b.right - r.left, b.bottom - r.top]; });
  }
  function lengths() {
    if (!L.names) return [];
    var box = range.appendChild(make('<div style="visibility:hidden">' + nameTags() + "</div>")), all = $$(".cfr-name", box).map(function (n, i) { return n.offsetHeight || colleges[i].short.length * 5.2; });
    box.remove();
    return all;
  }
  function nameTags() { return colleges.map(function (c, i) { return '<p class="cfr-name"' + (L.name ? ' style="transform:' + stood(L.X[i], L.name[i], L.bars ? 0 : 100) + '"' : "") + ">" + esc(c.short) + "</p>"; }).join(""); }
  /* a name reads from the bottom up: it stands on its point above a mountain, and hangs from it under a bar */
  function stood(x, y, up) { return "translate(calc(" + x.toFixed(1) + "px - 50%),calc(" + y.toFixed(1) + "px - " + up.toFixed(1) + "%)) rotate(180deg)"; }

  var paths = [];   /* the drawing that stands: whose path is whose, and the ground of each ridge, or the one zero line */
  function drawRange() {
    if (!peaks.length) return;
    halt();
    badges(look.bars ? 1 : 0);
    if (layout()) { size(); drawRidges(); drawNames(); if (at >= 0) pick(at); }
    /* after a turn the light and the lines come back over the shapes, rather than all at once */
    if (range.classList.contains("cfr-moving")) { range.getBoundingClientRect(); range.classList.remove("cfr-moving"); }
  }
  function size() {
    var svg = $("svg", range);
    svg.setAttribute("viewBox", "0 0 " + L.W + " " + L.H);
    [svg, $(".cfr-tags", range)].forEach(function (n) { if (L.swipes) n.style.width = L.W + "px"; else n.removeAttribute("style"); });
    if (L.bars) { svg.style.width = L.W + "px"; svg.style.height = L.H + "px"; }   /* one pixel for one, or the edges would leave their dots */
  }
  function drawRidges() {
    function shade(id, top, foot, stop, o1, o2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop style="stop-color:var(' + top + ');stop-opacity:' + o1 + '"/><stop offset="' + stop + '" style="stop-color:var(' + foot + ');stop-opacity:' + o2 + '"/></linearGradient>'; }
    /* the colors stay in place from one drawing to the next, so they can turn into each other */
    if (!$("defs", range)) $("svg", range).innerHTML = "<defs>" + RANGES.map(function (r, i) { return shade("cfr-m" + (i + 1), "--front-" + r[0], "--front-" + r[0] + "-foot", r[1], 1, 1) + shade("cfr-l" + (i + 1), "--front-lit", "--front-lit", 1, r[2], 0); }).join("") + '</defs><g class="cfr-rise"></g>';
    $(".cfr-rise", range).innerHTML = L.all.slice().reverse().map(function (l) { return l.svg(); }).join("") + (L.bars ? '<rect class="cfr-zero" x="-2" y="' + L.all[0].ground[0] + '" width="' + (L.W + 4) + '" height="' + L.all[0].ground[1] + '"/>' : "") + '<path class="cfr-pick"/>';
    paths = L.all.map(function (l) { return { order: l.order, all: $$(".cfr-ridge-" + l.k + '>path[fill^="url(#cfr-m"]', range), ground: $(".cfr-ridge-" + l.k + ">rect", range) || l.k === "s" && $(".cfr-zero", range) }; });
  }
  function drawNames() { $(".cfr-tags", range).innerHTML = tags() + '<div class="cfr-tip" hidden></div>'; light(); }
  /* a college's highest summit, or that of the one ridge that is picked out, and how high a name clears the rock under its width */
  function shown() { return ridgeOn ? L.all.filter(function (l) { return l.k === ridgeOn; }) : L.all; }
  function summit(i) { return Math.max.apply(null, shown().map(function (l) { return l.base + l.h[i]; })); }
  function rock(ls, x) { return Math.max.apply(null, ls.map(function (l) { return l.at(x); })); }
  function clear(i, x, half) { var m = summit(i); for (var a = x - half; a <= x + half; a += 4) m = Math.max(m, rock(L.all, a) - 6); return m; }
  function meet(a, b) { return a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]; }
  function tags() {
    if (!L || !home()) return "";
    if (L.bars || L.names) return L.names ? nameTags() : "";
    /* a few names, each in clear sky just above the rock under its width, and only where nothing is in its way */
    var X = L.X, front = ridgeOn ? L.all.slice(0, L.all.indexOf(shown()[0]) + 1) : L.all, crest = colleges.map(function (c, i) { return summit(i); });
    var width = colleges.map(function (c) { return c.short.length * 8; }), up = colleges.map(function (c, i) { return clear(i, X[i], width[i] / 2); });
    function box(i) { var y = L.H - up[i], w = width[i] + 16; return [X[i] - w / 2, X[i] + w / 2, y - 30, y]; }
    var got = [];
    colleges.map(function (c, i) { return i; }).sort(function (a, b) { return crest[b] - crest[a]; }).slice(0, 60).forEach(function (i) {
      if (got.length >= (L.small ? 3 : 10) || up[i] - crest[i] > 30) return;
      if (Math.max.apply(null, [-8, -4, 0, 4, 8].map(function (d) { return rock(front, X[i] + d); })) >= crest[i] + 5) return;
      var b = box(i);
      if (b[0] > 8 && b[1] < L.W - 8 && got.every(function (j) { return !meet(b, box(j)); })) got.push(i);
    });
    return got.map(function (i) { return '<p class="cfr-tag" style="left:' + X[i].toFixed(1) + "px;top:" + (L.H - up[i]).toFixed(1) + 'px">' + esc(colleges[i].short) + "</p>"; }).join("");
  }
  /* Where the lit names stand: each on its thread over its own mountain, slid along it or raised a row where another is in the way,
     and a name that stands there already as it is, if it can. Of all the ways, the one that keeps the most names, then the one
     that moves them least. Where a narrow window has no room for them all, the college named last goes without. */
  function spread(on, tags) {
    var best = { cost: Infinity }, box = range.appendChild(make('<div style="visibility:hidden">' + on.map(function (i) { return '<p class="cfr-tag">' + esc(colleges[i].short) + "</p>"; }).join("") + "</div>")), wide = $$("p", box).map(half);
    box.remove();
    var ways = on.map(function (i, j) {
      var short = colleges[i].short, w = wide[j], over = L.X[i], own = tags.filter(function (t) { return t.short === short; })[0], all = [];
      [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1].forEach(function (d) {
        var x = Math.min(L.W - 16 - w, Math.max(16 + w, over + d * (w + 5))), least = L.under(x - w - 3, x + w + 3) + 32, sky = L.H - clear(i, x, w) - 24, y = Math.max(least, sky);
        for (var row = 0; row < 3 && (!row || y - 30 * row >= least); row++) all.push({ short: short, w: w, x: x, y: y - 30 * row, over: over, drop: Math.max(18, L.H - summit(i) - y + 30 * row + 16), cost: Math.abs(d) + row * 1.2 + (y - sky) / 30 + (own ? 3 : 0) });
      });
      return own ? [Object.assign(own, { cost: 0 })].concat(all) : all;
    });
    (function next(n, had, cost) {
      if (cost >= best.cost) return;
      if (n === ways.length) { best = { all: had, cost: cost }; return; }
      ways[n].forEach(function (s) { if (had.every(function (t) { return !cross(s, t); })) next(n + 1, had.concat(s), cost + s.cost); });
      next(n + 1, had, cost + 100 - 30 * n);   /* more than all that moving them can come to */
    })(0, [], 0);
    return best.all;
  }
  function half(n) { return (n.offsetWidth || n.textContent.length * 8) / 2; }
  /* two names, or a name and the thread of the other */
  function cross(a, b) {
    function name(s) { return [s.x - s.w - 3, s.x + s.w + 3, s.y - 30, s.y]; }
    function thread(s) { return [s.over - 2, s.over + 2, s.y, s.y + (s.drop || 0)]; }
    return meet(name(a), name(b)) || meet(name(a), thread(b)) || meet(thread(a), name(b));
  }
  /* A college's light: the height of its middle, its width and its height. Where every name is shown it stays off the sky their small
     letters are read on: inside the rock, as large as the skyline over it allows, or from the zero line up. */
  function glow(i) {
    var h = summit(i), foot = L.all[0].base, wide = L.small ? 150 : 190, best = [0, 0, 0];
    if (L.bars) return L.names ? [(h + foot + 45) / 2, Math.max(56, L.each * 5), h - foot + 45] : [(h + foot) / 2, Math.max(56, L.each * 5), h - foot + 90];
    if (!L.names) return [h - wide * 0.17, wide, wide];
    [0.35, 0.45, 0.55, 0.65].forEach(function (part) {
      var x = L.X[i], mid = part * rock(L.all, x), r = wide / 2;
      for (var d = -r; d <= wide / 2; d += 5) if (x + d > 0 && x + d < L.W) r = Math.min(r, Math.sqrt(d * d + Math.pow(Math.max(0, rock(L.all, x + d) - 6 - mid), 2)));
      if (2 * r > best[1]) best = [mid, 2 * r, 2 * r];
    });
    return best;
  }
  /* The colleges this week's sentence names, lit: a light on the mountain or the bars, and the name above it on a thread. With
     College names on, the name that is there only brightens. A college the next sentence names too stays lit, so each light is one
     element, known by what it is and where. soft: the old lights fade, as the words do. */
  function light(soft) {
    if (!L || turning) return;
    var on = !week || !home() ? [] : $$(".cfr-now [data-cfr-college]", week).map(function (b) { return colleges.map(function (c) { return c.name; }).indexOf(b.getAttribute("data-cfr-college")); }).filter(function (i) { return i >= 0; });
    var tags = $$(".cfr-tags>.cfr-tag", range).map(function (n) { var s = n.textContent; return { n: n, short: s, w: half(n), x: parseFloat(n.style.left), y: parseFloat(n.style.top) }; });
    var layer = $(".cfr-lights", range), parts = [], spots = L.names ? [] : spread(on, tags);
    $$(".cfr-tags>.cfr-name", range).forEach(function (n, i) { n.classList.toggle("cfr-lit", on.indexOf(i) >= 0); });
    /* a name in the way of a lit one steps back. A lit college's own name is moved only where another stands in its place, so it does too */
    tags.forEach(function (t) { t.n.classList.toggle("cfr-yields", spots.indexOf(t) < 0 && spots.some(function (s) { return cross(s, t); })); });
    function px(v) { return v.toFixed(1) + "px"; }
    on.forEach(function (i) {
      var g = glow(i);
      parts.push('<i class="cfr-glow" style="left:' + px(L.X[i]) + ";top:" + px(L.H - g[0]) + ";width:" + px(g[1]) + ";height:" + px(g[2]) + '"></i>');
    });
    spots.forEach(function (s) { if (!s.n) parts.push('<p class="cfr-tag" style="left:' + px(s.x) + ";top:" + px(s.y) + ";--cfr-aside:" + px(s.over - s.x) + ";--cfr-drop:" + px(s.drop) + '">' + esc(s.short) + "</p>"); });
    if (!layer && parts.length) layer = range.insertBefore(make('<div class="cfr-lights"></div>'), $(".cfr-tags", range));
    if (!layer) return;
    layer.style.width = L.swipes ? L.W + "px" : "";
    var have = Array.prototype.slice.call(layer.children);
    parts.forEach(function (html) {
      var n = have.filter(function (h) { return h.cfrPart === html; })[0];
      if (n) n.classList.remove("cfr-goes"); else layer.appendChild(make(html)).cfrPart = html;
    });
    have.forEach(function (n) {
      if (parts.indexOf(n.cfrPart) >= 0) return;
      if (!soft) return n.remove();
      n.classList.add("cfr-goes");
      setTimeout(function () { if (n.classList.contains("cfr-goes")) n.remove(); }, 400);
    });
  }
  function ridge(k) {
    ridgeOn = k;
    if (k) root.setAttribute("data-cfr-ridge", k); else root.removeAttribute("data-cfr-ridge");
    $$("[data-cfr-ridge]", lead).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cfr-ridge") === k)); });
    if (peaks.length && !turning) drawNames();
  }

  /* ---------- from one look to the other ----------
     Each mountain slides to its new place and narrows into its bar, or the way back, in seven tenths of a second. It is the
     same shape all the way, with its light and its lines left out while it moves. A reader who asked for less motion has the
     new look at once. */
  var turning = 0, midway = null;
  function calm() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function halt() { if (turning) { cancelAnimationFrame(turning); below.style.visibility = ""; } turning = 0; midway = null; }
  function show(bars, names) {
    if (!L || bars === look.bars && names === look.names) return;
    look = { bars: bars, names: names };
    $$("[data-cfr-how]", how).forEach(function (b) { var k = b.getAttribute("data-cfr-how"); b.setAttribute("aria-pressed", String(k === "names" ? names : bars === (k === "bars"))); });
    $(".cfr-cap", early).textContent = CAPS[bars ? 1 : 0];
    range.setAttribute("aria-label", bars ? "Colleges, by district" : "Colleges, north to south");
    range.setAttribute("aria-valuenow", 1);
    range.setAttribute("aria-valuetext", bars ? "Arrow keys walk by district" : "Arrow keys walk from north to south");
    turn();
  }
  /* for each measure, every college's place across, half its width, its foot, its height and how much of a bar it is; then the grounds and the names */
  function places() {
    var m = L.bars ? 1 : 0;
    return { shapes: L.all.map(function (l) { return L.X.map(function (x, i) { return [x, l.w[i], L.H - l.base, l.h[i], m]; }); }), grounds: L.all.map(function (l) { return l.ground; }), names: L.names ? L.X.map(function (x, i) { return [x, L.name[i], 100 - 100 * m]; }) : null };
  }
  function turn() {
    var was = L, from = midway || places(), slid = range.scrollLeft, begun = 0;
    drop(); halt();
    if (!window.requestAnimationFrame || calm() || !layout()) return drawRange();
    if (was.swipes && !L.swipes) from.shapes.concat(from.names ? [from.names] : []).forEach(function (a) { a.forEach(function (v) { v[0] -= slid; }); });
    var to = places(), box = $(".cfr-tags", range), moves = JSON.stringify(from.shapes) !== JSON.stringify(to.shapes), stay = from.names && to.names, change = ".cfr-tag" + (stay ? "" : ",.cfr-name");
    range.classList.toggle("cfr-moving", moves);
    /* the long table far below slows every picture of the move, so it is left out of them while it is out of the window */
    if (below.getBoundingClientRect().top > window.innerHeight) below.style.visibility = "hidden";
    size();
    if (was.bars && !L.bars) drawRidges();   /* the mountains to come take the bars' places first */
    /* the ground changes color with the shapes on it, and thins into the zero line. It moves its text color, since a browser
       cannot start a fill from a mixed one */
    paths.forEach(function (p) { if (!p.ground) return; p.ground.setAttribute("width", L.W + 4); if (was.bars !== L.bars) p.ground.classList.add(L.bars ? "cfr-thins" : "cfr-lands"); });
    $$(change, box).concat($$(".cfr-lights>*", range)).forEach(function (n) { n.classList.add("cfr-goes"); });
    $$(change, make("<div>" + tags() + "</div>")).forEach(function (n) { n.classList.add("cfr-comes"); box.appendChild(n); });
    var names = stay ? $$(".cfr-name:not(.cfr-goes)", box) : [], steps = L.all.map(function (l, r) { return l.w.map(function (w, i) { return stride(Math.max(was.bars ? 0 : was.all[r].w[i], L.bars ? 0 : w)); }); });
    function frame(time) {
      begun = begun || time;
      var t = (time - begun) / 700, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
      if (t >= 1) return drawRange();
      function between(a, b) { return b.map(function (v, j) { return a[j] + (v - a[j]) * e; }); }
      midway = { shapes: to.shapes.map(function (row, r) { return row.map(function (v, i) { return between(from.shapes[r][i], v); }); }), grounds: to.grounds.map(function (g, r) { return between(from.grounds[r], g); }), names: stay ? to.names.map(function (v, i) { return between(from.names[i], v); }) : to.names };
      if (moves) paths.forEach(function (p, r) {
        p.order.forEach(function (i, q) { p.all[q].setAttribute("d", shape(peaks[i].s, steps[r][i], midway.shapes[r][i])); });
        if (p.ground) { p.ground.setAttribute("y", midway.grounds[r][0]); p.ground.setAttribute("height", midway.grounds[r][1]); }
      });
      if (was.bars !== L.bars) badges(midway.shapes[0][0][4]);
      names.forEach(function (n, i) { n.style.transform = stood.apply(null, midway.names[i]); });
      turning = requestAnimationFrame(frame);
    }
    turning = requestAnimationFrame(frame);
  }
  /* a college on its way: its skyline, with its sides drawn out to the edges and its heights to the top by as much as it is a bar */
  function shape(s, step, v) {
    var d = [], m = v[4], j, a, b;
    for (j = 0; j <= 64; j += step) {
      a = j / 32 - 1; b = s[j] / 99;
      a += (Math.min(1, Math.max(-1, (j - step) / (32 - step) - 1)) - a) * m;
      b += ((j && j < 64 ? 1 : 0) - b) * m;
      d.push(Math.round((v[0] + a * v[1]) * 10) / 10 + " " + Math.round((v[2] - v[3] * b) * 10) / 10);
    }
    return "M" + d.join("L") + "Z";
  }

  function facts(c) { return [[c.s, "students served"], [c.a, "units applied"], [c.t, "units transcribed"]].filter(function (f) { return f[0] != null; }).map(function (f) { return cap(few(f[0])) + " " + f[1]; }); }
  /* seek: a college outside the window comes into it, for the arrow keys and for a link */
  function pick(i, seek) {
    if (turning) drawRange();
    if (!L) return;
    at = i;
    var c = colleges[i], p = peaks[i], x = L.X[i], tip = $(".cfr-tip", range), says = facts(c), last = L.bars ? c.district : "Skyline of " + p.name + ", " + num(p.feet) + " feet, seen from the " + p.side;
    $(".cfr-pick", range).setAttribute("d", L.bars ? edge(i) : L.all.map(function (l) { return "M" + p.s.map(function (v, j) { return (x + (j / 32 - 1) * l.w[i]).toFixed(1) + " " + (L.H - l.base - l.h[i] * v / 99).toFixed(1); }).slice(6, 59).join("L"); }).join(""));
    if (seek && L.swipes && Math.abs(x - range.scrollLeft - L.wide / 2) > L.wide / 2 - 30) range.scrollLeft = x - L.wide / 2;
    tip.innerHTML = "<b>" + esc(c.name) + "</b>" + says.map(esc).join("<br>") + (last ? "<small>" + esc(last) + "</small>" : "");
    tip.hidden = false;
    var half = Math.min(L.wide / 2, (tip.offsetWidth || 340) / 2 + 8), left = range.scrollLeft;
    tip.style.left = Math.min(left + L.wide - half, Math.max(left + half, x)) + "px";
    tip.style.top = Math.max(150, L.H - Math.max.apply(null, L.all.map(function (l) { return l.base + l.h[i]; })) - 14) + "px";
    range.setAttribute("aria-valuenow", L.order.indexOf(i) + 1);
    range.setAttribute("aria-valuetext", [c.name].concat(says).join(", ") + (last ? ". " + last : ""));
  }
  function drop() {
    at = -1;
    var line = $(".cfr-pick", range), tip = $(".cfr-tip", range);
    if (line) line.removeAttribute("d");
    if (tip) tip.hidden = true;
  }
  function wireRange() {
    function over(e) {
      if (!L || !home() || turning) return;
      var touch = e.pointerType === "touch";
      if (touch && L.swipes !== (e.type === "pointerup")) return;   /* where the range swipes, a finger that moves is a swipe, and one that lifts has tapped */
      var b = range.getBoundingClientRect(), x = e.clientX - b.left + range.scrollLeft, y = e.clientY - b.top, i = 0;
      if (!touch && y < L.sky) return drop();
      L.X.forEach(function (v, j) { if (Math.abs(v - x) < Math.abs(L.X[i] - x)) i = j; });
      if (i !== at) pick(i);
    }
    ["pointermove", "pointerdown", "pointerup"].forEach(function (n) { range.addEventListener(n, over); });
    range.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") drop(); });   /* a tap keeps its college up */
    document.addEventListener("pointerdown", function (e) { if (at >= 0 && e.pointerType === "touch" && !range.contains(e.target)) drop(); });
    range.addEventListener("blur", drop);
    range.addEventListener("keydown", function (e) {
      var last = colleges.length - 1, on = L ? L.order.indexOf(at) : -1, to = { ArrowRight: on + 1, ArrowUp: on + 1, ArrowLeft: on - 1, ArrowDown: on - 1, PageUp: on + 10, PageDown: on - 10, Home: 0, End: last }[e.key];
      if (to != null && L) { e.preventDefault(); pick(L.order[Math.min(last, Math.max(0, to))], true); }
    });
    /* a new size, or words above that take more lines than they did */
    var watch = window.ResizeObserver && new ResizeObserver(function () { if (!L || L.wide !== range.clientWidth || L.H !== range.clientHeight || L.lead !== lead.offsetHeight) drawRange(); });
    if (watch) [range, lead].forEach(function (n) { watch.observe(n); }); else window.addEventListener("resize", drawRange);
  }
  function goCollege(name) {
    var i = -1;
    colleges.forEach(function (c, j) { if (c.name === name) i = j; });
    if (i < 0 || !viewOfToday()) return go("dashboard", "colleges");
    if (!home()) go("dashboard"); else shut(false);
    window.scrollTo(0, 0);
    if (root.hasAttribute("data-cfr-year")) drawLead(false);
    drawRange();
    range.focus({ preventScroll: true });
    pick(i, true);
  }
  function viewOfToday() { return menu.today && peaks.length; }

  /* ---------- Today, under the band ---------- */
  /* The parts of Today that have an address: #dashboard/figures opens All figures, #dashboard/colleges goes to the table. */
  var PARTS = { figures: { id: "cfr-figures", label: "All figures" }, path: { id: "cfr-path", label: "Path to 2030" }, colleges: { id: "cfr-colleges", label: "College Activity" } };
  function giveAddresses() {
    var p = $("#tab-dashboard"), was = p && p.getAttribute("data-sections"), have = [];
    if (!p) return;
    try { have = JSON.parse(was || "[]") || []; } catch (e) { have = []; }
    undo.push(function () {
      if (was == null) p.removeAttribute("data-sections"); else p.setAttribute("data-sections", was);
      $$(".cpl-sidebar-toc a").forEach(function (a) { if (PARTS[a.getAttribute("data-section-slug")]) a.parentNode.remove(); });
    });
    p.setAttribute("data-sections", JSON.stringify(have.concat(Object.keys(PARTS).map(function (k) { return { slug: k, id: PARTS[k].id, label: PARTS[k].label }; }))));
  }
  var early, late, below, history = null;
  function buildHome() {
    var old = $("#kpiSectionWrapper"), more = $("#cplAnalyticsWrapper"), table = $(".ca-card", pane), chart = $("#cplPathChart");
    early = make('<div class="cfr cfr-home"><p class="cfr-cap" hidden>' + CAPS[0] + "</p>" +
      '<div class="cfr-figs"></div><div class="cfr-also"></div><div class="cfr-more"></div><section class="cfr-fold" id="cfr-figures" hidden></section><section class="cfr-fold" id="cfr-path" aria-label="Path to 2030" hidden></section></div>');
    late = make('<div class="cfr cfr-home"><section class="cfr-wall" aria-labelledby="cfr-wall"><h2 class="cfr-two" id="cfr-wall">On view</h2><div class="cfr-hang"></div></section></div>');
    below = make('<section class="cfr cfr-below" id="cfr-colleges" aria-labelledby="caTitle"></section>');
    pane.insertBefore(early, old || pane.firstChild);
    pane.insertBefore(late, more || null);
    pane.insertBefore(below, more || null);
    move(table, below);
    if (chart) move(chart, $("#cfr-path", early));
    $(".cfr-more", early).innerHTML = [["figures", "All figures"], chart ? ["path", text($("h2", chart)).replace(/^.*?(Path to \d+)$/, "$1")] : null].filter(Boolean).map(function (f) { return '<button type="button" class="cfr-w" data-cfr-fold="' + f[0] + '" aria-expanded="false" aria-controls="cfr-' + f[0] + '">' + esc(f[1]) + "</button>"; }).join("");
  }

  var FIGURES = [
    { name: "Students served", kpi: "cumulative_students", past: "students", part: "colleges" },
    { name: "Units of credit applied", kpi: "eligible_units", past: "eligible_units", part: "colleges" },
    { name: "Units of credit transcribed", kpi: "transcripted_units", past: "transcribed_units", part: "colleges" },
    { name: "Estimated savings", kpi: "estimated_savings", past: "savings_m", unit: "M", part: "colleges" },
    { name: "Estimated impact over 20 years", kpi: "twenty_year_impact", past: "year_impact_b", unit: "B", part: "colleges" },
    { name: "Active colleges", kpi: "active_colleges", past: "active_colleges", part: "colleges" },
    { name: "Articulating colleges", kpi: "articulation_colleges", past: "articulating_colleges", part: "colleges" },
    { name: "Statewide exhibits", kpi: "statewide_exhibits", past: "ccc_exhibits", view: "commons", at: "lists/exhibits/statewide", also: "statewide exhibits" },
    { name: "Common exhibit titles", kpi: "map_exhibits", past: "common_titles", view: "commons", at: "lists/exhibits", also: "common exhibit titles" },
    { name: "College pathways with CPL", kpi: "pathways_with_cpl", past: "pathways_with_cpl", view: "cpl-pathways", also: "college pathways with CPL" },
    { name: "Apprentices", kpi: "apprenticeship_sprint", past: "students_apprentice", part: "colleges", also: "apprentices", goal: /goal ([\d,]+) for (\d{4}-\d\d)/ },
    { name: "Colleges with a Veteran Star", kpi: "veteran_sprint", past: "star_colleges", part: "colleges", also: "Veteran Star colleges" }
  ];
  /* A figure opens the place that holds what it counts; where that place is off this menu, the figure stays plain. */
  function place(f, inside) {
    if (f.part) return '<a class="cfr-w" href="#dashboard/' + f.part + '" data-cfr-tab="dashboard" data-cfr-part="' + f.part + '">' + inside + "</a>";
    if (!viewOf(f.view)) return "<b>" + inside + "</b>";
    return '<a class="cfr-w" href="#' + f.view + (f.at ? "/" + f.at : "") + '">' + inside + "</a>";
  }
  function published(f) { var v = kpi(f.kpi), s = v && typeof v === "object" ? v.value : v; return value(v) == null ? "" : String(s).trim(); }
  function drawAlso() {
    $(".cfr-also", early).innerHTML = FIGURES.filter(function (f) { return f.also && published(f); }).map(function (f) {
      var g = f.goal && f.goal.exec(String((kpi(f.kpi) || {}).sub || ""));
      return "<span>" + place(f, esc(published(f))) + (g ? " of " + g[1] : "") + " " + f.also + (g ? ", " + g[2] : "") + "</span>";
    }).join("");
  }

  /* Growth counts from the first day kept. A fall inside the history does not move that day: it can be one college's
     records leaving the count, and a later start would read their return as growth. */
  function growthStart(h) { return h[0]; }
  /* the last day kept at least n days back; none when the history does not reach that far */
  function daysBack(h, n) {
    var t = new Date(h[h.length - 1].date + "T00:00:00Z");
    t.setUTCDate(t.getUTCDate() - n);
    var day = t.toISOString().slice(0, 10), rows = h.filter(function (r) { return r.date <= day; });
    return rows[rows.length - 1] || null;
  }
  var MONTHS = "January February March April May June July August September October November December".split(" ");
  function dayName(d, year) { var p = d.split("-"); return MONTHS[p[1] - 1] + " " + Number(p[2]) + (year ? ", " + p[0] : ""); }
  /* "April" while the year is the same as today's, and "April 2026" from the next one on */
  function monthName(d, today) { var p = d.split("-"); return MONTHS[p[1] - 1] + (p[0] === today.split("-")[0] ? "" : " " + p[0]); }
  function change(f, now, then) {
    var a = now && now[f.past], b = then && then[f.past];
    if (typeof a !== "number" || typeof b !== "number") return "";
    var d = a - b, m = Math.abs(d), sign = d < 0 ? "−" : "+";
    if (f.unit === "B") return m < 0.005 ? "no change" : sign + "$" + m.toFixed(2) + "B";
    if (f.unit === "M") return m < 0.05 ? "no change" : sign + "$" + (m < 10 ? m.toFixed(1) : num(m)) + "M";
    return Math.round(m) ? sign + num(m) : "no change";
  }
  function spark(h, key) {
    var v = h.filter(function (r, i) { return i % 4 === 0 || i === h.length - 1; }).map(function (r) { return r[key]; }).filter(function (n) { return typeof n === "number"; });
    if (v.length < 2) return "";
    var low = Math.min.apply(null, v), high = Math.max.apply(null, v);
    return '<svg viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true"><path d="M' + v.map(function (n, i) { return (i / (v.length - 1) * 100).toFixed(2) + " " + (42 - (n - low) / (high - low || 1) * 36).toFixed(2); }).join("L") + '"/></svg>';
  }
  function drawGrowth() {
    var h = history, now = h[h.length - 1], from = growthStart(h), was = monthName(from.date, now.date);
    var more = now.active_colleges - from.active_colleges, impact = published({ kpi: "twenty_year_impact" });
    var each = per(now.eligible_units, now.students), had = per(from.eligible_units, from.students);
    var figs = [
      ["Students", "students", "", now.active_colleges > 0 ? num(now.active_colleges) + " colleges" + (more > 0 ? ", up from " + num(from.active_colleges) : "") : ""],
      ["Units applied", "eligible_units", "", each ? each + " per student" + (had && had !== each ? ", " + (Number(each) > Number(had) ? "up" : "down") + " from " + had : "") : ""],
      ["Units transcribed", "transcribed_units", "", now.eligible_units > 0 ? Math.round(now.transcribed_units / now.eligible_units * 100) + "% of units applied" : ""],
      ["Savings", "savings_m", "M", now.savings_m > 0 ? "$" + num(now.savings_m) + "M in all" + (value(impact) != null && /B$/.test(impact) ? ", $" + value(impact).toFixed(1) + " billion over 20 years" : "") : ""]
    ];
    /* only what grew: a figure that is missing or has not moved is left out */
    $(".cfr-figs", early).innerHTML = figs.filter(function (f) { return now[f[1]] - from[f[1]] >= 1; }).map(function (f) {
      var d = num(now[f[1]] - from[f[1]]);
      return '<div><h2 title="Counted from ' + dayName(from.date, true) + '">' + f[0] + " since " + was + '</h2><p class="cfr-n"><a class="cfr-w" href="#dashboard/figures" data-cfr-tab="dashboard" data-cfr-part="figures">' + (f[2] ? '<span class="cfr-plus">+</span>$' + d + f[2] : "+" + d) + "</a></p>" + spark(h, f[1]) + (f[3] ? "<p>" + f[3] + "</p>" : "") + "</div>";
    }).join("");
  }
  function drawFigures() {
    var h = history, now = h && h[h.length - 1], back = [1, 7, 30].map(function (n) { return h && daysBack(h, n); });
    var rows = FIGURES.filter(published), old = $("#kpiSectionWrapper");
    $("#cfr-figures", early).innerHTML = '<h2 tabindex="-1" id="cfr-figures-name">All figures</h2><div class="cfr-scroll" role="region" aria-labelledby="cfr-figures-name" tabindex="0"><table class="cfr-table"><thead><tr><th scope="col">Figure</th><th scope="col">Today</th>' + (h ? [1, 7, 30].map(function (n) { return '<th scope="col" title="' + dayName(now.date, true) + ", less the last figure kept " + n + (n > 1 ? " days" : " day") + ' before">' + n + (n > 1 ? " days" : " day") + "</th>"; }).join("") : "") + "</tr></thead><tbody>" +
      rows.map(function (f) { return '<tr><th scope="row">' + place(f, esc(f.name)) + "</th><td>" + esc(published(f)) + "</td>" + (h ? back.map(function (b) { return "<td>" + (change(f, now, b) || "new") + "</td>"; }).join("") : "") + "</tr>"; }).join("") + "</tbody></table></div>" +
      (old ? '<div class="cfr-more"><button type="button" class="cfr-w" data-cfr-fold="kpis" aria-expanded="' + old.classList.contains("cfr-open") + '" aria-controls="kpiSectionWrapper">Breakdowns and sources</button></div>' : "");
  }
  /* All figures and Path to 2030 open in place, and keep an address so that a link can open them */
  function fold(name, show, quiet) {
    var box = name === "kpis" ? $("#kpiSectionWrapper") : document.getElementById((PARTS[name] || {}).id);
    if (!box) return;
    if (name === "kpis") { box.classList.toggle("cfr-open", show); box.classList.remove("collapsed"); if (show) window.dispatchEvent(new Event("resize")); } else box.hidden = !show;   /* the cards measure themselves on resize */
    $$('[data-cfr-fold="' + name + '"]').forEach(function (b) { b.setAttribute("aria-expanded", String(show)); });
    if (quiet) return;
    try { window.history.replaceState(window.history.state, "", location.pathname + location.search + (show ? "#dashboard/" + name : "")); } catch (e) { /* the fold opens all the same */ }
  }
  function unfold(part) {
    if (!early || !part) return;
    if (part === "kpis") { fold("figures", true, true); fold("kpis", true, true); }
    if (part === "figures" || part === "path") fold(part, true, true);
  }

  /* ---------- the week, in a sentence for each thing the colleges did ---------- */
  function weekLines(w) {
    function who(n) { return '<button type="button" class="cfr-w" data-cfr-college="' + esc(n) + '">' + esc(n) + "</button>"; }
    function say(rows, first) { return (rows || []).map(function (r, i) { return who(r[0]) + (i ? " " : " " + first[0] + " ") + num(r[1]) + (i ? "" : first[1]); }); }
    var lines = [say(w.students, ["served", " more students"]), say(w.applied, ["applied", " more units of credit"]), say(w.transcribed, ["transcribed", " more units"])].filter(function (l) { return l.length; }).map(function (l) { return list(l) + "."; });
    (w.reached || []).forEach(function (r) { lines.push(who(r[0]) + " passed its first ten students and has now served " + num(r[1]) + "."); });
    if (w.moved > 0) lines.push(num(w.moved) + (w.moved === 1 ? " college" : " colleges") + " moved forward since " + dayName(w.since) + ".");
    return lines;
  }
  /* In the band's right third, one sentence at a time. Each stands seven seconds, the pace of the CPL stories (MS in
     library/story_hero.js). Nobody listening to the page is interrupted: a sentence is announced after Next, and never when it comes
     by itself. */
  var week = null, told = 0;
  function drawWeek(lines) {
    if (week || FRONT.failed) return;
    if (!lines.length) return drawRange();   /* the room kept for it has gone */
    var many = lines.length > 1;
    week = make('<section class="cfr-week" aria-labelledby="cfr-week"><h2 id="cfr-week">This week in the colleges</h2><div class="cfr-lines" aria-live="off">' + lines.map(function (l) { return "<p>" + l + "</p>"; }).join("") + "</div>" +
      (many ? '<div class="cfr-turns"><button type="button" class="cfr-w" data-cfr-turn="next">Next</button><button type="button" class="cfr-w" data-cfr-turn="pause" data-word="Pause">Pause</button>' + word("week", "See all") + "</div>" : "") + "</section>");
    band.insertBefore(week, how);
    if (many) {
      $(".cfr-nav", band).appendChild(panel("week", "All of this week"));
      $(".cfr-in", panels.week).innerHTML = '<h2 tabindex="-1">This week in the colleges</h2><ul class="cfr-told">' + lines.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>";
      turns[0] = turner(week, 7000, function (asked) { tell(told + 1, asked); });
    }
    tell(0);
    drawRange();
    /* the letters these sentences are set in may still be on their way, and they decide how much room a sentence takes */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawRange);
  }
  /* One size for all of them: the largest, up to 27 pixels, at which the tallest still fits beside the figures, or in the room kept
     for it under them on a narrow window. */
  function fitWeek() {
    if (!week) return;
    var size = 27, room = parseFloat(getComputedStyle(week).minHeight) || lead.offsetHeight;
    do week.style.setProperty("--cfr-line", size / 16 + "rem"); while (week.offsetHeight > room && (size -= 0.5) >= 17);
  }
  function tell(n, asked) {
    var box = $(".cfr-lines", week), all = $$("p", box);
    told = n % all.length;
    box.setAttribute("aria-live", asked ? "polite" : "off");
    all.forEach(function (p, i) { p.classList.toggle("cfr-now", i === told); });
    light(true);
  }

  /* ---------- what turns by itself: the week's sentences, and the programs on CPL Pathways' card ---------- */
  /* Each one shown has its whole time (pace), and has it again after any wait. A block waits while the pointer or the keyboard is in
     it, while it is out of sight (away), while a panel is open, while the browser tab is hidden and after Pause; where less motion is
     asked for, it is turned by hand. Beside Sierra's open panel it stays, and looks again when its time is over.
     The week comes first. The card turns two seconds or more from it, so the two never move together. */
  var turns = [], APART = 2000;
  function turner(block, pace, next) {
    var t = { block: block, pace: pace, due: 0, last: 0, near: false, away: false }, timer = 0, paused = false, pause = $("[data-cfr-turn=pause]", block);
    function waits() { return !block.isConnected || paused || t.near || t.away || !!openKey || document.hidden || !home() || calm() || !!$(":focus-visible", block); }
    function first() { return turns[0] && turns[0] !== t ? turns[0] : null; }
    /* its pace, or the nearest time to it that leaves the week its two seconds on either side */
    function time() {
      var w = first(), since = w && w.due ? (pace + Date.now() - w.due + 2 * w.pace) % w.pace : APART, until = w ? w.pace - since : APART;
      return since < APART ? pace + APART - since : until < APART ? pace - APART + until : pace;
    }
    /* the week waited or was turned by hand since, and is too close now */
    function close() { var w = first(), now = Date.now(); return !!w && (now - w.last < APART / 2 || !!w.due && w.due - now < APART / 2); }
    function turn(asked) { t.last = Date.now(); next(asked); }
    t.wind = function () {
      clearTimeout(timer); t.due = 0;
      if (waits()) return;
      var ms = time(); t.due = Date.now() + ms;
      timer = setTimeout(function () { if (!waits() && !close() && !root.classList.contains("sbar-open")) turn(); t.wind(); }, ms);
    };
    t.rest = function () { pause.hidden = calm(); t.wind(); };
    t.press = function (k) {
      if (k === "next") turn(true); else { paused = !paused; pause.textContent = paused ? "Play" : "Pause"; }
      t.wind();
    };
    block.addEventListener("pointerenter", function () { t.near = true; t.wind(); });
    block.addEventListener("pointerleave", function () { t.near = false; t.wind(); });
    ["focusin", "focusout"].forEach(function (n) { block.addEventListener(n, t.wind); });
    t.rest();
    return t;
  }
  function wind() { turns.forEach(function (t) { t.wind(); }); }

  /* ---------- on view: the places worth a visit ---------- */
  /* What hangs when nobody has chosen, in order. The first is the large one. */
  var WALL = ["cpl-pathways", "commons", "credential-catalog", "fact-sheet", "public-library", "sierra"], MOST = 8;
  /* The views with a picture, cobi_front/wall_<view>.webp (prototype/cobi_front/wall_pictures.js takes them), and the part that
     stays where the window is narrower than the picture: from its left edge, or its middle. Any other view hangs as a plate. */
  var PICTURES = { "cpl-pathways": "0", "commons": "0", "credential-catalog": "0", "fact-sheet": "0", "public-library": "0", "sierra": "50%", "skyview": "50%" };
  /* The programs CPL Pathways' card turns through, in order: control number, title, college. Each stands in CPL Pathways' own lists
     and has a picture of its page, cobi_front/wall_cpl-pathways_<control number>.webp. */
  var FEATURED = [["05100", "Fire Technology", "San Diego Miramar College"], ["04209", "Automotive Technology", "Santa Ana College"],
    ["40061", "Cyber Defense", "Riverside City College"], ["42158", "Field Ironworkers", "Cerritos College"],
    ["40653", "Hospitality Management", "Santa Ana College"], ["41544", "Emergency Management", "Moreno Valley College"]];
  /* A caption is the view's own line (LINES). These were written for the wall. */
  var CAPTIONS = {
    "skyview": "Every course in the state, by subject",
    "commons": "The colleges’ own catalogs, program by program",
    "public-library": "Guides, films and briefs",
    "sierra": "Answers about credit for prior learning"
  };
  /* Where each one hangs, for any number of them. Four hang as one across the page over a row of three. */
  function hangs(i, n) {
    if (!i) return n === 1 || n === 4 ? "cfr-wide" : "cfr-large";
    if (n !== 4 && i < 3) return "cfr-side";
    return n !== 4 && i - 3 < [0, 4, 2][(n - 3) % 3] ? "cfr-half" : "cfr-third";
  }
  /* The choice is made on the Admin tab's Front page card and arrives with the menu's arrangement (nav_overlay.js), a moment
     after the page draws. The wall keeps its room, unseen, until then, a second and a half at most (wire, below), so WALL
     never flashes before a choice. With no choice, or no answer, WALL is what hangs. */
  var waiting = true, hung = null;
  function chosen() { var N = window.CPL_NAV_OVERLAY; return N && N.front && N.front() || WALL; }
  function drawWall() {
    /* a view this reader's menu does not hold never hangs, and the next one takes its place */
    var hang = $(".cfr-hang", pane), shows, shown = chosen().filter(function (k, i, all) { return all.indexOf(k) === i; }).map(viewOf).filter(Boolean).slice(0, MOST).map(function (x) { return x.view; });
    hang.parentNode.hidden = !shown.length;
    hang.classList.toggle("cfr-unseen", waiting);
    var now = shown.map(function (v, i) {
      var at = PICTURES[v.key], many = v.key === "cpl-pathways", file = v.key + (many ? "_" + FEATURED[0][0] : ""), pic = at ? '<span class="cfr-pic"><img src="' + picture(file) + '" alt="" loading="lazy"' + (at === "0" ? "" : ' style="object-position:' + at + ' 0"') + "></span>" : '<span class="cfr-pic cfr-plate" aria-hidden="true">' + SKY + "<b>" + esc(v.name) + "</b></span>";
      return '<figure class="' + hangs(i, shown.length) + '"><figcaption>' + link(v) + "<span>" + esc(CAPTIONS[v.key] || v.line) + "</span></figcaption>" + (many ? '<div class="cfr-shows">' + pic + examples(v) + "</div>" : pic) + "</figure>";
    }).join("");
    if (now === hung) return;
    hang.innerHTML = hung = now;
    if (turns[1]) { turns[1].wind(); delete turns[1]; }   /* the card that stood here is off the page, and stops */
    if ((shows = $(".cfr-shows", hang))) turns[1] = showcase(shows.parentNode);
  }

  /* ---------- CPL Pathways' card: one featured program at a time ---------- */
  /* Under the picture: the program it shows, a link to that program's own page as a student has it, and the way to every pathway,
     which the card's name opens too. */
  function examples(v) {
    return '<div class="cfr-feat"><div class="cfr-eg">Featured example: <span class="cfr-egs" aria-live="off">' + FEATURED.map(function (f) { return '<a class="cfr-w" href="' + esc("#cpl-pathways/college/" + encodeURIComponent(f[2]) + "/record/" + f[0] + "/public") + '">' + esc(f[1] + ", " + f[2]) + "</a>"; }).join("") + "</span></div>" +
      '<div class="cfr-turns"><button type="button" class="cfr-w" data-cfr-turn="next">Next</button><button type="button" class="cfr-w" data-cfr-turn="pause" data-word="Pause">Pause</button>' + link(v, "", "All pathways") + "</div></div>";
  }
  function picture(name) { return "cobi_front/wall_" + name + ".webp"; }
  /* The first picture comes with the page, and each of the others while the one before it stands. One that has not arrived is never
     shown: the card keeps the one it has, and a program whose picture cannot be had is passed over. */
  function showcase(card) {
    var box = $(".cfr-pic", card), egs = $(".cfr-egs", card), says = $$(".cfr-w", egs), pics = [$("img", box)], here = [true], at = 0, asked = false, t;
    function after(n) { do n = (n + 1) % FEATURED.length; while (here[n] === null); return n; }
    function show(n, aloud) {
      at = n;
      egs.setAttribute("aria-live", aloud ? "polite" : "off");
      pics.concat(says).forEach(function (x) { if (x) x.classList.toggle("cfr-now", x === pics[n] || x === says[n]); });
      bring(after(n));
    }
    function bring(n) {
      if (pics[n]) return;
      var x = pics[n] = new Image();
      x.alt = ""; here[n] = false;
      x.onload = function () { here[n] = true; if (asked) { asked = false; show(n, true); } };
      x.onerror = function () { here[n] = null; x.remove(); bring(after(at)); };
      x.src = picture("cpl-pathways_" + FEATURED[n][0]);
      box.appendChild(x);
    }
    pics[0].classList.add("cfr-now"); says[0].classList.add("cfr-now");
    t = turner(card, 8000, function (byHand) { var n = after(at); if (here[n]) show(n, byHand); else { bring(n); asked = asked || !!byHand; } });
    /* out of sight it stands still, and asks for no picture */
    if (window.IntersectionObserver) { t.away = true; new IntersectionObserver(function (list) { t.away = !list[list.length - 1].isIntersecting; if (!t.away) bring(after(at)); t.wind(); }, { threshold: 0.25 }).observe(box); } else bring(after(at));
    return t;
  }

  var filled = false;
  function fillHome() {
    if (filled) return;
    filled = true;
    drawFigures();
    get("kpi_history.json").then(function (h) { history = (Array.isArray(h) ? h : []).filter(function (r) { return r && r.date && r.students > 0; }); if (!history.length) { history = null; return; } drawGrowth(); drawFigures(); }).catch(function () { /* no history: today's figures stand alone */ });
    readWeek().then(drawWeek);
  }

  /* ---------- the search box also knows every view and every college ---------- */
  function wireSearch() {
    undo.push(function () { delete window.CPL_QS_MORE; });
    window.CPL_QS_MORE = function (q, found) {
      var s = q.toLowerCase(), seen = {}, out = [];
      if (!s) return [];
      function best(a) { return a.filter(function (x) { return x.name.toLowerCase().indexOf(s) >= 0; }).sort(function (x, y) { return (x.name.toLowerCase().indexOf(s) > 0) - (y.name.toLowerCase().indexOf(s) > 0); }).slice(0, 5); }
      best(views().map(function (x) { return { name: x.view.name, view: x.view, group: x.group }; })).forEach(function (x) {
        seen[x.view.tab || x.view.key] = 1;
        out.push({ label: x.name, meta: x.group.word, named: true, open: function () { if (x.view.tab) go(x.view.tab); else { shut(false); var a = $('nav.cpl-tabs [data-nav-link="' + x.view.key + '"]'); if (a) a.click(); } } });
      });
      best((window.COLLEGE_ACTIVITY_DATA || []).map(function (r) { return { name: r.college, row: r }; })).forEach(function (x) {
        var n = /^\s*</.test(String(x.row.students)) ? 1 : counted(x.row.students);
        out.push({ label: x.name, meta: n == null ? "" : few(n) + " students", named: true, open: function () { goCollege(x.name); } });
      });
      return out.concat((found || []).filter(function (e) { return !(e.hint && !e.hint.filter_hint && seen[e.hint.tab]); })).slice(0, 10);
    };
  }

  /* A side panel starts under the band, as the course panel and the stories panel already do by themselves, and reaches
     the top of the window once the band has scrolled away. The number stands in a small sheet of its own: a panel that
     is drawn later finds it there, and a scroll restyles the panels alone, never the whole page. */
  var under = document.createElement("style");
  function underBand() {
    var rule = "html.cfr-on :is(.cdd-panel,.sbar,.cplpw-panel,.cpladp-panel,.drawer){--cfr-under:" + Math.max(0, Math.round(band.getBoundingClientRect().bottom)) + "px}";
    if (under.textContent !== rule) under.textContent = rule;
  }

  /* ---------- listening ---------- */
  function wire() {
    /* after a failure the old front is showing, so nothing here acts */
    function live(f) { return function (e) { if (!FRONT.failed) f(e); }; }
    document.addEventListener("click", live(function (e) {
      var path = e.composedPath ? e.composedPath() : [], t = e.target && e.target.closest ? e.target : null, b = t && t.closest("a.cfr-w,a.cfr-mark,a.cfr-skip,button.cfr-w");
      var plain = !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
      if (!b) { if (openKey && !path.some(function (n) { return n === panels[openKey] || n === panels.views || n === opener; })) shut(false); return; }
      function a(n) { return b.getAttribute("data-cfr-" + n); }
      if (b.tagName === "A" && !plain) return;
      if (a("skip") != null) { e.preventDefault(); main.scrollIntoView(); return toMain(); }
      if (a("home") != null) { e.preventDefault(); return goHome(); }
      if (a("tab")) { e.preventDefault(); return go(a("tab"), a("part")); }
      if (a("open")) return open(a("open"), b);
      if (a("way") != null) { shut(false); if (b.getAttribute("href").charAt(0) === "#") toMain(); return; }   /* the link itself goes there; its row is about to leave */
      if (a("close") != null) return shut(true);
      if (a("site")) { var sel = $(".cobi-orgswitch-sel"); shut(false); if (sel) { sel.value = a("site"); sel.dispatchEvent(new Event("change", { bubbles: true })); } return toMain(); }
      if (a("search") != null) { shut(false); window.scrollTo(0, 0); var box = $("#qs-input"); if (box) box.focus(); return; }
      if (a("ridge")) return ridge(ridgeOn === a("ridge") ? null : a("ridge"));
      if (a("ahead") != null) return drawLead(!!a("ahead"));
      if (a("turn")) return turns.forEach(function (t) { if (t.block.contains(b)) t.press(a("turn")); });
      if (a("how")) return a("how") === "names" ? show(look.bars, !look.names) : show(a("how") === "bars", look.names);
      if (a("college")) return goCollege(a("college"));
      if (a("fold")) return fold(a("fold"), b.getAttribute("aria-expanded") !== "true");
      if (b.tagName === "A") shut(false);
    }));
    document.addEventListener("keydown", live(function (e) { if (e.key === "Escape") { if (openKey) shut(true); else if (at >= 0) drop(); } }));
    window.addEventListener("cpl-tab-activated", live(sync));
    document.addEventListener("visibilitychange", live(wind));
    var less = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    if (less && less.addEventListener) less.addEventListener("change", live(function () { turns.forEach(function (t) { t.rest(); }); }));
    /* before the router hears of it, so the way back already names the place left */
    window.addEventListener("hashchange", live(function (e) { leave("#" + (String(e.oldURL || "").split("#")[1] || "")); }), true);
    ["cpl-session-changed", "cpl-auth-change", "cpl-team-pass-unlocked", "focus", "storage"].forEach(function (n) { window.addEventListener(n, live(drawWords)); });
    /* the foot of the band moves when the page scrolls, when the window changes, and when a view changes the band's height */
    document.head.appendChild(under); underBand();
    ["scroll", "resize"].forEach(function (n) { window.addEventListener(n, live(underBand), { passive: true }); });
    if (window.ResizeObserver) { new ResizeObserver(live(underBand)).observe(band); new ResizeObserver(live(rowHigh)).observe(over); }
    /* the old menu is the source: a site picked, an arrangement arriving from Admin or a view hidden shows here at once */
    if (window.MutationObserver) new MutationObserver(live(function () { drawMenu(); drawWords(); })).observe($("nav.cpl-tabs"), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["style", "href", "data-org-hidden", "data-nav-hidden"] });
    /* what hangs on the wall comes with that arrangement, and again when Admin saves another */
    var N = window.CPL_NAV_OVERLAY, seen = live(function () { waiting = false; drawWall(); });
    if (N && N.whenRead) { N.onChange(live(drawWall)); N.whenRead().then(seen); setTimeout(seen, 1500); } else seen();
  }

  function start() {
    try {
      endStill();
      build();
      buildHome();
      moveControls();
      drawMenu();
      drawLead(false);
      wireRange();
      wireSearch();
      wire();
      sync();
      root.classList.add("cfr-ready");
    } catch (e) {
      FRONT.on = false; FRONT.failed = e;
      putBack();
      if (window.console) console.error("[cobi_front] the old front is showing:", e);
      return;
    }
    /* the range is drawn once, with the week's words already over it: their small file was asked for together with the skylines,
       and is waited for a second and a half at most */
    var week = new Promise(function (ok) { if (weekRead) weekRead.then(ok); else ok(); setTimeout(ok, 1500); });
    Promise.all([skylines, week]).then(function (files) {
      readPeaks(files[0]);
      range.hidden = how.hidden = false; range.setAttribute("aria-valuemax", colleges.length);
      drawRange();
      $(".cfr-cap", early).hidden = false;
      get(DISTRICTS).then(readDistricts).catch(function () { /* the names on the page stand in */ });
    }).catch(function () { peaks = []; range.hidden = how.hidden = true; });
    /* a link to a part of Today was followed before the parts above it were drawn, so go there again */
    var part = home() && (location.hash || "").split("/")[1], to = part && document.getElementById(part === "kpis" ? "kpiSectionWrapper" : part === "analytics" ? "cplAnalyticsWrapper" : (PARTS[part] || {}).id);
    if (to) to.scrollIntoView();
  }
  FRONT.menu = function () { return menu; };
  FRONT.wall = { views: WALL, most: MOST, pictures: PICTURES, featured: FEATURED };   /* the Admin tab's Front page card starts from this */
  FRONT._growthStart = growthStart; FRONT._monthName = monthName; FRONT._daysBack = daysBack; FRONT._weekLines = weekLines; FRONT._hangs = hangs; FRONT._colleges = function () { return colleges; };
  /* Every other script sets itself up on DOMContentLoaded. This one waits for all of them, then draws. */
  function ready() { giveAddresses(); setTimeout(start, 0); }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready);
    if (window.requestAnimationFrame) requestAnimationFrame(drawStill);
  } else ready();
})();
