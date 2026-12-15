// story_hero.js — the My CPL Story hero on the public funding page (S797, 2026-12-12).
//
// Sam, 2026-12-11, on the Team Library: "Looks so great with the mini stories in the hero. Let's make that the rule for
// all the views with the hero"; then on the funding page mock (https://claude.ai/artifact/BWANFw78ckTq9GaYazYYwG):
// "looks perfect". The masthead becomes the hero: the title and the count cards on the white-to-light-blue wash, a
// student's photo in the curve on the right, 7 seconds each with a 1.2-second fade, the story (name, caption, quote)
// tight against the photo and the My CPL Story mark on its lower edge. The stories are read from the story view itself
// (var S in library/my-cpl-story/index.html), as the Team Library reads them (library.js heroFill), so nothing here is
// copied but the framing each photo needs: FRAME is library.js HERO_FRAME, and
// tests/funding_story_hero.test.js fails when the two differ. With no script, or no stories, the masthead stays as it
// was. Reduced motion shows one photo and no Pause.
(function () {
  "use strict";
  var doc = document, DIR = "../library/my-cpl-story/", MS = 7000;
  var FRAME = {
    valencia: { contain: true, ds: "1.2", d0: "100% 0%", bg: "black" },
    ismael: { dy: "62%", py: "55%" }, brody: { dy: "27%", py: "29%" }, luis: { dy: "20%", py: "22%" },
    christian: { dy: "30%", py: "30%" }, randy: { dy: "22%", py: "22%" }, matthewm: { dy: "9%", py: "16%" }, april: { dy: "60%", py: "40%" },
    jorge: { dy: "70%", py: "30%" }, garet: { dy: "70%", py: "22%" }, corey: { dy: "80%", py: "32%" }, koa: { dy: "42%", py: "42%" },
    santiagojr: { dy: "40%", py: "35%", ds: "1.65", ps: "1.65", d0: "56% 38%" }, santiagosr: { dy: "40%", py: "35%", ds: "1.65", ps: "1.65", d0: "28% 38%" },
    nadine: { dy: "12%", py: "15%" }, brandon: { dy: "55%", py: "52%" }, josias: { dy: "20%", py: "22%" }, haley: { dy: "75%", py: "70%" },
    marth: { dy: "90%", py: "42%" }, matthewh: { dy: "22%", py: "16%" }, johnn: { dy: "55%", py: "55%", ds: "1.65", ps: "1.65", d0: "45% 55%" },
    kevin: { contain: true, bg: "kevin" }, eric: { dy: "80%", py: "32%" }, connor: { dy: "90%", py: "28%" },
    julio: { dy: "60%", py: "60%", ds: "1.65", ps: "1.65", d0: "50% 62%" }, david: { dy: "80%", py: "42%" }, joey: { dy: "30%", py: "12%" },
    darrell: { dy: "40%", py: "42%" }, mauricio: { dy: "40%", py: "40%" }, harold: { dy: "60%", py: "55%" }, johnr: { dy: "85%", py: "80%" },
    jason: { dy: "30%", py: "32%" }, rocio: { dy: "40%", py: "42%" }, juan: { dy: "30%", py: "30%" }, sierra: { dy: "75%", py: "70%" },
    doron: { dy: "80%", py: "32%" }, perry: { dy: "75%", py: "70%" }
  };
  // The phone band's own vertical framing, where a face sits too low for the 180px band (Sam, 2026-12-12: "move david
  // up if possible"). Applied as --by on the slide; every other photo keeps its FRAME dy.
  var BAND_Y = { david: "80%" };
  function caption(p) {
    var lead = p.units ? p.units + " units of CPL" + (p.unitsNote ? " " + p.unitsNote : "") : (p.unitsLabel && p.unitsLabel.indexOf("TBD") < 0 ? p.unitsLabel : "");
    return lead ? lead + " at " + p.college : p.college;
  }
  function parse(html) {
    var at = String(html || "").indexOf("var S=");
    if (at < 0) return null;
    try {
      var S = JSON.parse(html.slice(at + 6).split("\n")[0].replace(/;\s*$/, ""));
      return Array.isArray(S) ? S.filter(function (p) { return p && p.k && p.photo && !/_cta\./.test(p.photo); }) : null;
    } catch (e) { return null; }
  }
  function css() {
    if (doc.getElementById("fh-css")) return;
    var st = doc.createElement("style");
    st.id = "fh-css";
    st.textContent = [
      // The Library's hero tokens, scoped to the hero: light values, then the dark theme's.
      ".fh-hero{--fh-wash:#FFFFFF;--fh-page:var(--paper,#F5FAFF);--fh-end:#EAF4FB;--fh-glow:rgba(205,226,245,.45);--fh-glow0:rgba(205,226,245,0);" +
        "--fh-chip:rgba(255,255,255,.94);--fh-name:#072C66;--fh-cap:#002F6D;--fh-head:#082B61;--fh-mark:#7A5A14;--fh-sigglow:rgba(255,255,255,.95);--fh-black:#000000;--fh-onphoto:#FFFFFF;--fh-scrim:rgba(0,0,0,.86);--fh-scrim2:rgba(0,0,0,.62);--fh-scrim0:rgba(0,0,0,0)}",
      ":root[data-theme=dark] .fh-hero{--fh-wash:#12233D;--fh-page:#0B1628;--fh-end:#10284A;--fh-glow:rgba(60,100,160,.25);--fh-glow0:rgba(60,100,160,0);" +
        "--fh-chip:rgba(18,35,61,.94);--fh-name:#E8F0FB;--fh-cap:#D5E3F7;--fh-head:#D5E3F7;--fh-mark:#F2B527;--fh-sigglow:rgba(11,22,40,.95)}",
      ".masthead.fh-hero{position:relative;z-index:1;background:radial-gradient(circle at 54% 55%,var(--fh-glow),var(--fh-glow0) 32%)," +
        "linear-gradient(90deg,var(--fh-wash) 0%,var(--fh-wash) 51%,var(--fh-page) 72%,var(--fh-end) 100%)}",
      ".fh-hero .head{display:grid;grid-template-columns:58% 42%;grid-template-areas:'text photo' 'sig photo';grid-template-rows:auto 1fr;" +
        "min-height:clamp(380px,30vw,520px);padding-block:0;max-width:none;padding-inline:0}",
      ".fh-hero .mh-text{grid-area:text;padding:clamp(28px,4vw,56px) clamp(16px,4vw,40px) 0;align-self:end}",
      ".fh-hero h1{text-align:left;font-size:clamp(2.2rem,1.4rem + 2.8vw,3.6rem);line-height:1}",
      ".fh-hero .title-accent{display:none}",
      // The cards beside the photo: All conditions met across the top, the other conditions two by two under it.
      // The selector carries .masthead so it outweighs every column rule in simple_view.js, the six-across one
      // (.sv-cards.sv-six) included. The two style blocks land in whichever order the stories fetch and the live
      // data finish, so an equal-weight rule here lost on some loads and the cards squeezed six across beside the
      // photo (Sam, 2026-12-15, on Edge and Firefox; Chrome had the other order). tests/funding_hero_cards.test.js.
      ".masthead.fh-hero .sv-cards:not([hidden]){grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:36rem}",
      ".fh-hero .sv-cardw:first-child{grid-column:1 / -1}",
      ".masthead.fh-hero .sv-cardw:nth-child(n+4) .sv-tip{left:0;right:auto}",
      // Beside the photo the labels wrap rather than cut off (the bar view keeps one line).
      ".fh-hero .sv-k{white-space:normal;overflow:visible}",
      ".fh-photo{grid-area:photo;position:relative;min-height:100%}",
      ".fh-slide{position:absolute;inset:0;overflow:hidden;clip-path:ellipse(67% 60% at 75% 50%);opacity:0;transition:opacity 1.2s ease}",
      ".fh-slide.on{opacity:1}",
      ".fh-slide img{width:100%;height:100%;display:block;object-fit:cover;object-position:50% var(--dy,30%);transform:scale(var(--ds,1));transform-origin:var(--do,50% 50%)}",
      ".fh-slide.contain img{object-fit:contain;object-position:100% 0%}",
      ".fh-slide.bg-black,.fh-slide.bg-kevin{background:var(--fh-black)}",
      ".fh-pause{position:absolute;z-index:4;right:16px;bottom:16px;min-height:28px;padding:3px 12px;border:0;border-radius:999px;background:var(--fh-chip);" +
        "color:var(--fh-head);font:inherit;font-size:.86rem;text-decoration:underline;text-underline-offset:3px;cursor:pointer}",
      ".fh-pause:focus-visible{outline:2px solid var(--focus-ring,#1671D9);outline-offset:2px}",
      ".fh-sig{grid-area:sig;position:relative;z-index:1;align-self:end;justify-self:end;max-width:34rem;text-align:right;margin-right:clamp(-44px,-3vw,-18px);" +
        "padding:14px 0 40px clamp(16px,4vw,40px);display:grid;gap:4px;font-family:var(--serif,Georgia,serif)}",
      ".fh-sig p{margin:0}",
      ".fh-sig .nm{font-size:clamp(1.6rem,1.2rem + 1.2vw,2.3rem);font-weight:700;color:var(--fh-name);line-height:1.05}",
      ".fh-sig .cap{font-size:16px;color:var(--fh-cap)}",
      ".fh-sig .hd{font-size:18px;font-style:italic;color:var(--fh-head)}",
      ".fh-markwrap{position:absolute;z-index:3;left:20%;bottom:-22px;pointer-events:none;" +
        "filter:drop-shadow(0 0 2px var(--fh-sigglow)) drop-shadow(0 0 7px var(--fh-sigglow)) drop-shadow(0 0 14px var(--fh-sigglow))}",
      ".fh-mark{display:block;width:clamp(200px,19vw,280px);aspect-ratio:1600/484;background:var(--fh-mark);" +
        "-webkit-mask:var(--sigmask) no-repeat center/contain;mask:var(--sigmask) no-repeat center/contain;transform:rotate(-2deg)}",
      "@media (max-width:760px){.fh-hero .head{grid-template-columns:minmax(0,1fr);grid-template-areas:'text' 'photo' 'sig';grid-template-rows:auto 200px auto;min-height:0}" +
        ".fh-hero .mh-text{padding:24px clamp(16px,4vw,40px) 18px}.fh-photo{min-height:200px}.fh-slide{clip-path:none}.fh-markwrap{left:16px;bottom:-18px}.fh-mark{width:190px}" +
        ".fh-sig{align-self:start;justify-self:stretch;text-align:left;margin:0;max-width:none;padding:24px clamp(16px,4vw,40px)}" +
        ".fh-slide img{object-position:50% var(--py,var(--dy,30%));transform:scale(var(--ps,var(--ds,1)))}" +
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
        ".fh-slide img{object-position:30% var(--by,var(--dy,30%));transform:scale(var(--ds,1));transform-origin:30% var(--by,var(--dy,30%))}.fh-slide.contain img{object-position:0% 0%;transform-origin:0% 0%}" +
        ".fh-sig{grid-area:photo;z-index:3;align-self:stretch;justify-self:end;width:42%;box-sizing:border-box;align-content:start;text-align:left;" +
        "padding:12px 12px 12px 4px;gap:1px;background:none}" +
        ".fh-sig .nm{font-size:clamp(1.6rem,8.4vw,2.2rem);line-height:1;margin-bottom:4px;overflow-wrap:anywhere}.fh-sig .cap{font-size:12.5px;line-height:1.3}" +
        ".fh-sig .hd{font-size:13px;line-height:1.3}" +
        ".fh-markwrap{z-index:4;top:auto;bottom:-14px;left:auto;right:10px;filter:none}.fh-mark{width:clamp(110px,32vw,140px)}" +
        ".fh-pause{top:8px;bottom:auto;right:auto;left:8px}" +
        "}",
      "@media (prefers-reduced-motion:reduce){.fh-slide{transition:none}.fh-pause{display:none}}",
      "@media print{.fh-photo,.fh-sig{display:none}.fh-hero .head{display:block;min-height:0}}"
    ].join("\n");
    doc.head.appendChild(st);
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function build(stories) {
    var sec = doc.querySelector("section.masthead"), head = sec && sec.querySelector(".head");
    if (!head || head.querySelector(".fh-photo") || !stories || !stories.length) return;
    css();
    sec.classList.add("fh-hero");
    head.insertAdjacentHTML("beforeend",
      '<div class="fh-photo" id="fh-photo"><span class="fh-markwrap" aria-hidden="true"><span class="fh-mark"></span></span>' +
      stories.map(function (p, n) {
        var f = FRAME[p.k] || {}, v = [];
        if (f.dy) v.push("--dy:" + f.dy); if (f.py) v.push("--py:" + f.py); if (f.ds) v.push("--ds:" + f.ds);
        if (f.ps) v.push("--ps:" + f.ps); if (f.d0) v.push("--do:" + f.d0); if (BAND_Y[p.k]) v.push("--by:" + BAND_Y[p.k]);
        return '<div class="fh-slide' + (f.contain ? " contain" : "") + (f.bg ? " bg-" + f.bg : "") + (n ? "" : " on") + '"' +
          (v.length ? ' style="' + v.join(";") + '"' : "") + '><img src="' + esc(DIR + p.photo) + '" alt="" decoding="async"' + (n ? ' loading="lazy"' : "") + "></div>";
      }).join("") +
      '<button type="button" class="fh-pause" id="fh-pause">Pause photos</button></div>' +
      '<div class="fh-sig"><p class="nm" id="fh-name"></p><p class="cap" id="fh-cap"></p><p class="hd" id="fh-head"></p></div>');
    head.style.setProperty("--sigmask", "url(" + DIR + "assets/sam_signature.png)");
    var clips = head.querySelectorAll(".fh-slide"), i = 0, timer = null, paused = false;
    var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    function sign(n) {
      var p = stories[n];
      doc.getElementById("fh-name").textContent = p.name;
      doc.getElementById("fh-cap").textContent = caption(p);
      doc.getElementById("fh-head").textContent = p.head || "";
    }
    function show(n) { clips[i].classList.remove("on"); i = n; clips[i].classList.add("on"); sign(i); }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    function play() { stop(); if (!paused && !reduce.matches && clips.length > 1) timer = setInterval(function () { show((i + 1) % clips.length); }, MS); }
    var pb = doc.getElementById("fh-pause");
    if (clips.length < 2) pb.hidden = true;
    pb.addEventListener("click", function () { paused = !paused; pb.textContent = paused ? "Play photos" : "Pause photos"; if (paused) stop(); else play(); });
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) stop(); else play(); });
    sign(0); play();
  }
  if (!window.fetch) return;
  window.fetch(DIR + "index.html").then(function (r) { return r.ok ? r.text() : ""; }).then(function (h) { build(parse(h)); }).catch(function () {});
  window.CPL_FUNDING_HERO = { frame: FRAME, parse: parse, caption: caption };
})();
