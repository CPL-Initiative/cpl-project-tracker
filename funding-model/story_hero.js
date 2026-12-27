// story_hero.js — the My CPL Story hero on the public funding page (S797, 2026-12-12).
//
// Sam, 2026-12-11, on the Team Library: "Looks so great with the mini stories in the hero. Let's make that the rule for
// all the views with the hero"; then on the funding page mock (https://claude.ai/artifact/BWANFw78ckTq9GaYazYYwG):
// "looks perfect". The masthead becomes the hero: the title and the count cards on the white-to-light-blue wash, a
// student's photo in the curve on the right, 7 seconds each with a 1.2-second fade, the story (name, caption, quote)
// tight against the photo and the My CPL Story mark on its lower edge. The stories are read from the story view itself
// (var S in library/my-cpl-story/index.html), as the Team Library reads them (library.js heroFill). Since S815
// (2026-12-15) the read, the framing (FRAME, equal to library.js HERO_FRAME), the rotation, Pause, the hidden-tab pause
// and reduced motion live in the one shared component, library/story_hero.js, which every public hero loads; this file
// keeps only the funding page's layout: its CSS and the frame it draws in the masthead. With no shared script, or no
// stories, the masthead stays as it was. Reduced motion shows one photo and no Pause.
(function () {
  "use strict";
  var doc = document, DIR = "../library/my-cpl-story/", SH = window.CPL_STORY_HERO;
  // The phone band's own vertical framing (David's band, Sam 2026-12-12) lives in the shared file since S849 as BAND_Y,
  // set by its slides() on every hero, so the preview's Hero header frames the band as this page does.
  function css() {
    if (doc.getElementById("fh-css")) return;
    var st = doc.createElement("style");
    st.id = "fh-css";
    st.textContent = [
      // The Library's hero tokens, scoped to the hero: light values, then the dark theme's.
      ".fh-hero{--fh-wash:#FFFFFF;--fh-page:var(--paper,#F5FAFF);--fh-end:#EAF4FB;--fh-glow:rgba(205,226,245,.45);--fh-glow0:rgba(205,226,245,0);" +
        "--fh-chip:rgba(255,255,255,.94);--fh-name:#072C66;--fh-cap:#002F6D;--fh-head:#082B61;--fh-mark:#7A5A14;--fh-plate:transparent;--fh-plpad:0;--fh-sigglow:rgba(255,255,255,.95);--fh-black:#000000;--fh-onphoto:#FFFFFF;--fh-scrim:rgba(0,0,0,.86);--fh-scrim2:rgba(0,0,0,.62);--fh-scrim0:rgba(0,0,0,0)}",
      ":root[data-theme=dark] .fh-hero{--fh-wash:#12233D;--fh-page:#0B1628;--fh-end:#10284A;--fh-glow:rgba(60,100,160,.25);--fh-glow0:rgba(60,100,160,0);" +
        "--fh-chip:rgba(18,35,61,.94);--fh-name:#E8F0FB;--fh-cap:#D5E3F7;--fh-head:#D5E3F7;--fh-mark:#F2B527;--fh-sigglow:rgba(11,22,40,.95);--fh-plate:#FFFFFF;--fh-plpad:3px 6px}",
      ".masthead.fh-hero{position:relative;z-index:1;background:radial-gradient(circle at 54% 55%,var(--fh-glow),var(--fh-glow0) 32%)," +
        "linear-gradient(90deg,var(--fh-wash) 0%,var(--fh-wash) 51%,var(--fh-page) 72%,var(--fh-end) 100%)}",
      // The public header standard (Sam, 2026-12-27: "the same blue header with the downlight and seal ... I don't want anything else
      // changed on the page"): the ground is library/public_band.css, and only the words' colors follow it. On paper the light ground stays.
      "@media screen{:root .masthead.fh-hero.cpl-band{--fh-wash:var(--band);--fh-chip:color-mix(in srgb,var(--band) 90%,transparent);--fh-name:var(--on-band);--fh-cap:var(--on-band);--fh-head:var(--on-band);" +
        "--fh-mark:var(--band-gold);--fh-sigglow:var(--band);--fh-plate:#FFFFFF;--fh-plpad:3px 6px}" +
        ".cpl-band.fh-hero h1,.cpl-band.fh-hero .ver,.masthead.cpl-band.fh-hero .mh-update{color:var(--on-band)}" +
        // The six boxes keep their own white ground. A pressed one was told by its navy edge, which the blue swallows, so on the band it takes a
        // white ring clear of the box; the keyboard's ring is white here too (the blue one reads 2.8 to 1 on this ground).
        ".cpl-band.fh-hero .sv-card[aria-pressed=\"true\"]{box-shadow:0 0 0 2px var(--band),0 0 0 4px var(--on-band)}" +
        ".cpl-band.fh-hero :is(.sv-card,.fh-pause,a,button):focus-visible{outline-color:var(--on-band)}}",
      "@media screen and (max-width:760px){.cpl-band.fh-hero .fh-photo{background:none}.cpl-band.fh-hero .fh-slide::after{content:none}" +
        ".cpl-band.fh-hero .fh-slide{-webkit-mask:linear-gradient(to right,#000 62%,transparent);mask:linear-gradient(to right,#000 62%,transparent)}}",
      ".fh-hero .head{display:grid;grid-template-columns:58% 42%;grid-template-areas:'text photo' 'sig photo';grid-template-rows:auto 1fr;" +
        "min-height:clamp(380px,30vw,520px);padding-block:0;max-width:none;padding-inline:0}",
      // S844 (Sam, 2026-12-19, the hero mock https://claude.ai/artifact/FM8PXBoPgefCU2GjaatQjM, "let's roll with that"):
      // the same pieces in the same places, shorter: about 360px at 1900px wide, where it was about 840. The title,
      // its note, the cards' padding and gaps are tighter, and the text sits at the top.
      ".fh-hero .mh-text{grid-area:text;padding:clamp(16px,1.6vw,28px) clamp(16px,2vw,40px) 16px;align-self:start}",
      ".fh-hero h1{text-align:left;font-size:clamp(1.9rem,1.2rem + 1.7vw,2.9rem);line-height:1.05;margin:0 0 4px}",
      ".fh-hero .mh-update{margin:0 0 10px;font-size:.95rem}",
      ".fh-hero .title-accent{display:none}",
      // The cards beside the photo: All conditions met across the top, the other conditions two by two under it.
      // The selector carries .masthead so it outweighs every column rule in simple_view.js, the six-across one
      // (.sv-cards.sv-six) included. The two style blocks land in whichever order the stories fetch and the live
      // data finish, so an equal-weight rule here lost on some loads and the cards squeezed six across beside the
      // photo (Sam, 2026-12-15, on Edge and Firefox; Chrome had the other order). tests/funding_hero_cards.test.js.
      ".masthead.fh-hero .sv-cards:not([hidden]){grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:36rem}",
      ".masthead.fh-hero .sv-cardw:first-child{grid-column:1 / -1}",
      ".masthead.fh-hero .sv-cardw:nth-child(n+4) .sv-tip{left:0;right:auto}",
      // S844: above the phone the six cards sit in two rows of three, capped near 640px (the mock), each card tighter;
      // a phone keeps the layout above.
      "@media (min-width:761px){.masthead.fh-hero .sv-cards:not([hidden]){grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-width:40rem}" +
        ".masthead.fh-hero .sv-cardw:first-child{grid-column:auto}" +
        ".masthead.fh-hero .sv-card{padding:4px 8px;border-radius:6px}" +
        ".masthead.fh-hero .sv-card[aria-pressed=\"true\"]{padding:3px 7px}" +
        ".masthead.fh-hero .sv-n{font-size:clamp(1.25rem,1rem + .6vw,1.5rem)}" +
        ".masthead.fh-hero .sv-k{font-size:.86rem}" +
        ".masthead.fh-hero .sv-cardw:nth-child(3n) .sv-tip{left:auto;right:0}}",
      // Beside the photo the labels wrap rather than cut off (the bar view keeps one line).
      ".fh-hero .sv-k{white-space:normal;overflow:visible}",
      ".fh-photo{grid-area:photo;position:relative;min-height:100%}",
      ".fh-slide{position:absolute;inset:0;overflow:hidden;clip-path:ellipse(67% 60% at 75% 50%);opacity:0;transition:opacity 1.2s ease}",
      ".fh-slide.on{opacity:1}",
      ".fh-slide img{width:100%;height:100%;display:block;object-fit:cover;object-position:var(--dx,50%) var(--dy,30%);transform:scale(var(--ds,1));transform-origin:var(--do,50% 50%)}",
      ".fh-slide.contain img{object-fit:contain;object-position:100% 0%}",
      // A story framed in the manager with Show the whole photo (S822): the photo whole, over a soft blurred copy of itself.
      ".fh-slide.fit img{position:relative;object-fit:contain}",
      ".fh-slide.fit img.sh-back{position:absolute;inset:0;object-fit:cover;object-position:50% 50%;transform:scale(1.15);transform-origin:50% 50%;filter:blur(18px) brightness(.8)}",
      ".fh-slide.bg-black,.fh-slide.bg-kevin{background:var(--fh-black)}",
      ".fh-pause{position:absolute;z-index:4;right:16px;bottom:16px;min-height:28px;padding:3px 12px;border:0;border-radius:999px;background:var(--fh-chip);" +
        "color:var(--fh-head);font:inherit;font-size:.86rem;text-decoration:none;text-underline-offset:3px;cursor:pointer}",
      ".fh-pause:is(:hover,:focus-visible){text-decoration:underline}",
      ".fh-pause:focus-visible{outline:2px solid var(--focus-ring,#1671D9);outline-offset:2px}",
      ".fh-sig{grid-area:sig;position:relative;z-index:1;align-self:end;justify-self:end;max-width:34rem;text-align:right;margin-right:clamp(-44px,-3vw,-18px);" +
        "padding:14px 0 40px clamp(16px,4vw,40px);display:grid;gap:4px;font-family:var(--serif,Georgia,serif)}",
      ".fh-sig p{margin:0}",
      // S844: on a wide screen hug() moves the story to the hero's foot, right-aligned with a 24px pad, its right edge
      // at the photo's center and each line held 36px short of the photo's curve by a right float shaped to it.
      ".fh-hero.fh-hug .head{position:relative}",
      ".fh-hero.fh-hug .fh-sig{position:absolute;grid-area:auto;bottom:24px;display:block;margin:0;padding:0;max-width:none}",
      ".fh-hero.fh-hug .fh-sig .sh-logo{display:inline-block;vertical-align:top}",
      ".fh-hugf{display:none}",
      ".fh-hero.fh-hug .fh-hugf{display:block;float:right}",
      ".fh-sig .nm{font-size:clamp(1.6rem,1.2rem + 1.2vw,2.3rem);font-weight:700;color:var(--fh-name);line-height:1.05}",
      ".fh-sig .cap{font-size:16px;color:var(--fh-cap)}",
      ".fh-sig .hd{font-size:18px;font-style:italic;color:var(--fh-head)}",
      // A story's college logo (2026-12-15), below the headline: no plate on the light wash, a light plate in Dark.
      ".fh-sig .sh-logo{display:block;justify-self:end;height:auto;width:auto;max-height:clamp(40px,2rem + 1.4vw,56px);max-width:min(16rem,100%);object-fit:contain;" +
        "margin-top:4px;padding:var(--fh-plpad);border-radius:4px;background:var(--fh-plate)}",
      ".fh-markwrap{position:absolute;z-index:3;left:20%;bottom:-22px;pointer-events:none;" +
        "filter:drop-shadow(0 0 2px var(--fh-sigglow)) drop-shadow(0 0 7px var(--fh-sigglow)) drop-shadow(0 0 14px var(--fh-sigglow))}",
      ".fh-mark{display:block;width:clamp(200px,19vw,280px);aspect-ratio:1600/484;background:var(--fh-mark);" +
        "-webkit-mask:var(--sigmask) no-repeat center/contain;mask:var(--sigmask) no-repeat center/contain;transform:rotate(-2deg)}",
      "@media (max-width:760px){.fh-hero .head{grid-template-columns:minmax(0,1fr);grid-template-areas:'text' 'photo' 'sig';grid-template-rows:auto 200px auto;min-height:0}" +
        ".fh-hero .mh-text{padding:24px clamp(16px,4vw,40px) 18px}.fh-photo{min-height:200px}.fh-slide{clip-path:none}.fh-markwrap{left:16px;bottom:-18px}.fh-mark{width:190px}" +
        ".fh-sig{align-self:start;justify-self:stretch;text-align:left;margin:0;max-width:none;padding:24px clamp(16px,4vw,40px)}" +
        ".fh-slide img{object-position:var(--dx,50%) var(--py,var(--dy,30%));transform:scale(var(--ps,var(--ds,1)));transform-origin:var(--po,var(--do,50% 50%))}" +
        // On a phone the story sits beside a smaller photo on black (Sam, 2026-12-12: "put it all in white font on
        // the black background of the photo to save space"; then "try putting the fade vertically on the left,
        // shrink the photos 40%"; then "how about on the right"). The band is 180px, 40% under the 300px it
        // replaced; the photo takes its left 58% and fades into black at its right edge, and the words start under
        // the mark's left edge ("narrow the text block so the names start under the signature"), so the words sit on a plain band whatever the photo, and
        // every face stays whole. The photo keeps its desktop framing, which is cut for a portrait panel too.
        // Then "fade to white instead of black and make text co dark blue": the band and the fade take the hero's
        // own wash (white in light, the dark wash in dark) and the words keep the hero's CO blues.
        // Then of Valencia, "keep her face to the ... left!", and "all pics tend to the left": every photo leans left
        // in its box, so faces stay clear of the fade.
        // Then "move signature to lower left bottom of pic and move the name up to where sig was and max the name
        // size": the mark sits on the photo's lower left, its glow over the photo, and the name leads the words at the top.
        // Then "move sig down a little so sig overlays the next block ... the y's on My and Story": the mark's tails
        // hang past the photo's foot onto the section below, as on the desktop hero.
        ".fh-hero .head{grid-template-areas:'text' 'photo';grid-template-rows:auto 180px}" +
        ".fh-photo{min-height:180px;background:var(--fh-wash)}" +
        ".fh-slide{right:42%;clip-path:none}" +
        ".fh-slide::after{content:'';position:absolute;inset:0 0 0 auto;width:34%;background:linear-gradient(to left,var(--fh-wash),transparent)}" +
        ".fh-slide img{object-position:var(--dx,30%) var(--by,var(--dy,30%));transform:scale(var(--ds,1));transform-origin:var(--dx,30%) var(--by,var(--dy,30%))}.fh-slide.contain img{object-position:0% 0%;transform-origin:0% 0%}" +
        ".fh-sig{grid-area:photo;z-index:3;align-self:stretch;justify-self:end;width:42%;box-sizing:border-box;align-content:start;text-align:left;" +
        "padding:12px 12px 12px 4px;gap:1px;background:none}" +
        ".fh-sig .nm{font-size:clamp(1.6rem,8.4vw,2.2rem);line-height:1;margin-bottom:4px;overflow-wrap:anywhere}.fh-sig .cap{font-size:12.5px;line-height:1.3}" +
        ".fh-sig .hd{font-size:13px;line-height:1.3}.fh-sig .sh-logo{justify-self:start;max-height:40px}" +
        ".fh-markwrap{z-index:4;top:auto;bottom:-14px;left:auto;right:10px;filter:none}.fh-mark{width:clamp(110px,32vw,140px)}" +
        // With college logos (2026-12-15) the words need room above the mark: the band was 216px, the same for every story.
        // S822 (2026-12-16): the logo is sized by a box, up to 40px high here in place of 28px, so the band is 228px;
        // measured at 390px, the tightest story (Valencia, Santiago Jr.) ends 7px above the mark, as it did before.
        ".fh-hero.fh-logos .head{grid-template-rows:auto 228px}.fh-logos .fh-photo{min-height:228px}" +
        ".fh-pause{top:8px;bottom:auto;right:auto;left:8px}" +
        "}",
      "@media (prefers-reduced-motion:reduce){.fh-slide{transition:none}.fh-pause{display:none}}",
      "@media print{.fh-photo,.fh-sig{display:none}.fh-hero .head{display:block;min-height:0}}"
    ].join("\n");
    doc.head.appendChild(st);
  }
  // The masthead's frame, drawn once the stories are read: the photo curve with the mark and Pause, the story beside it.
  function frame(stories) {
    var sec = doc.querySelector("section.masthead"), head = sec && sec.querySelector(".head");
    if (!head || head.querySelector(".fh-photo")) return false;
    css();
    sec.classList.add("fh-hero", "cpl-band");
    if ((stories || []).some(function (p) { return p && p.logo; })) sec.classList.add("fh-logos");
    head.insertAdjacentHTML("beforeend",
      '<div class="fh-photo" id="fh-photo"><span class="fh-markwrap" aria-hidden="true"><span class="fh-mark"></span></span>' +
      '<button type="button" class="fh-pause" id="fh-pause">Pause photos</button></div>' +
      '<div class="fh-sig"><span class="fh-hugf" aria-hidden="true"></span><p class="nm" id="fh-name"></p><p class="cap" id="fh-cap"></p><p class="hd" id="fh-head"></p></div>');
    head.style.setProperty("--sigmask", "url(" + DIR + "assets/sam_signature.png)");
    var win = doc.defaultView || window, again = function () { hug(); };
    win.addEventListener("resize", again);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(again);
    return true;
  }
  // The story at the hero's foot (S844, Sam's mock): above 760px the story sits 24px over the hero's foot, its right
  // edge at the photo's center, and a right float shaped to the photo's curve (clip-path ellipse(67% 60% at 75% 50%))
  // holds each line GAP px short of it. When the story would rise into the cards, the hero grows to clear them by
  // CLEAR px. Run after every story change, resize and font load; on a phone it clears itself and the stack stays.
  var GAP = 36, CLEAR = 14, watched = false, queued = false;
  // The cards paint and unhide when the live data answers, often after the stories (COBIx on #5137): watch them and
  // the text column, and lay the story out again on the next frame whenever either changes.
  function later() {
    if (queued) return;
    queued = true;
    var win = doc.defaultView || window, go = function () { queued = false; hug(); };
    if (win.requestAnimationFrame) win.requestAnimationFrame(go); else win.setTimeout(go, 16);
  }
  function watch(head) {
    if (watched) return;
    watched = true;
    var win = doc.defaultView || window, cards = head.querySelector(".sv-cards"), text = head.querySelector(".mh-text");
    if (cards && win.MutationObserver) new win.MutationObserver(later).observe(cards, { attributes: true, attributeFilter: ["hidden", "class"], childList: true });
    if (text && win.ResizeObserver) new win.ResizeObserver(later).observe(text);
  }
  function hug() {
    var sec = doc.querySelector("section.masthead.fh-hero"), head = sec && sec.querySelector(".head");
    var sig = head && head.querySelector(".fh-sig"), f = sig && sig.querySelector(".fh-hugf"), ph = head && head.querySelector(".fh-photo");
    if (!sig || !f || !ph) return;
    watch(head);
    var win = doc.defaultView || window;
    head.style.minHeight = "";
    if (win.matchMedia && win.matchMedia("(max-width:760px)").matches) {
      sec.classList.remove("fh-hug"); sig.style.right = sig.style.width = ""; f.style.cssText = ""; f.removeAttribute("style"); f.removeAttribute("data-shape"); return;
    }
    sec.classList.add("fh-hug");
    var under = false;
    f.style.cssText = "";
    for (var pass = 0; pass < 10; pass++) {
      var hr = head.getBoundingClientRect(), pr = ph.getBoundingClientRect();
      if (!(pr.width > 0 && pr.height > 0)) return;  // no layout (a test DOM): leave the story where it is
      var mk = head.querySelector(".fh-mark"), edge = SH.curve(pr, mk ? mk.getBoundingClientRect() : null, GAP), cx = edge.cx;
      // Its left edge: just past the cards where the story fits beside them, else the text column's edge.
      var text = head.querySelector(".mh-text"), tl = text ? text.getBoundingClientRect().left : hr.left;
      var cw = head.querySelector(".sv-cards:not([hidden])"), cwr = cw ? cw.getBoundingClientRect() : null;
      var from = !under && cwr && cwr.width && cx - (cwr.right + 32) >= 420 ? cwr.right + 32 : tl;
      sig.style.right = Math.max(0, hr.right - cx) + "px";
      sig.style.width = Math.max(0, cx - from) + "px";
      // The float is in place while the story is measured: the story's box grows to hold it, so the shape is drawn
      // for the height the story has with its lines wrapped, and a pass or two settles it.
      var sr = sig.getBoundingClientRect(), minx = SH.narrowest(edge, sr.top, sr.height);
      // Beside the cards, the curve can leave the story a column a few words wide (1366px at the full hero height,
      // S847): under 360px at its narrowest row, it goes under the cards instead.
      if (!under && from > tl && minx - from < 360) { under = true; f.style.cssText = ""; head.style.minHeight = ""; continue; }
      SH.shapeFloat(f, edge, sr.top, sr.height, minx);  // the shared curve (library/story_hero.js), one GAP short
      if (Math.abs(sig.getBoundingClientRect().height - sr.height) > 1) continue;  // reshape to the new wrap first
      // The cards' own row: the story clears it only where the two share columns (the story sits beside it when it fits).
      var cards = head.querySelector(".sv-cards:not([hidden])") || head.querySelector(".mh-update") || head.querySelector("h1");
      var cr = cards ? cards.getBoundingClientRect() : null, s2 = sig.getBoundingClientRect();
      var left = s2.right, rg = doc.createRange ? doc.createRange() : null;
      Array.prototype.forEach.call(sig.querySelectorAll("p,img"), function (n) {
        var r = n.getBoundingClientRect();
        if (n.tagName !== "IMG" && rg) { rg.selectNodeContents(n); r = rg.getBoundingClientRect(); }  // the words, not the block
        if (r.width) left = Math.min(left, r.left);
      });
      var short = cr && left < cr.right + CLEAR ? cr.bottom + CLEAR - s2.top : 0;
      // Beside the cards it also clears the line above them (S847): that line runs wider than the cards, and at 1600px
      // the story's name and caption sat on it. Measured by its words, so a short line leaves the story where it is.
      var up = head.querySelector(".mh-update") || head.querySelector("h1");
      if (up && rg) {
        rg.selectNodeContents(up);
        var ur = rg.getBoundingClientRect();
        if (ur.width && left < ur.right + CLEAR) short = Math.max(short, ur.bottom + CLEAR - s2.top);
      }
      // Beside the cards the story wraps into the gap; when it rises out of the hero there, it goes under them.
      if (!under && s2.top < hr.top + 8) { under = true; f.style.cssText = ""; head.style.minHeight = ""; continue; }
      if (short <= 0.5) break;
      head.style.minHeight = (head.getBoundingClientRect().height + short) + "px";
    }
  }
  if (!SH) return;
  SH.mount({
    dir: DIR, ready: frame, photo: "#fh-photo", slide: "fh-slide", on: "on", pause: "#fh-pause",
    name: "#fh-name", cap: "#fh-cap", head: "#fh-head", shown: function () { hug(); }
  });
  window.CPL_FUNDING_HERO = { frame: SH.frame, parse: SH.parse, caption: SH.caption, hug: hug };
})();
