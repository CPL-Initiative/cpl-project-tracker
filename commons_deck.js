/* College Collections as slides (Sam, 2026-12-26: "add a slide deck button to a deck based on all this. start with vision and basics and move
   progressively to technical"). Every slide draws from words and figures the page already holds: the Vision Statement and the cards' lines come in with
   the call, the procedures and the schema from commons_how.js, the figures from the file counted at publish. Nothing is typed a second time, so the deck
   says what the page says. Read on the press; one slide shows at a time, and printing lays out one slide a page. */
(function () {
  "use strict";
  var MIX = function (n) { return "color-mix(in srgb,var(--on-seal-blue) " + n + "%,var(--seal-blue))"; },
    LINK = "color-mix(in srgb,var(--cobalt-on-dark) 45%,var(--on-seal-blue))", SUN = "var(--cmn-sun-beam)";
  function css() {
    if (document.getElementById("commons-deck-css")) return;
    var s = document.createElement("style"); s.id = "commons-deck-css";
    s.textContent = [
      /* --u is one hundredth of a slide's width, so a slide keeps its proportions on a laptop, a projector and paper; a phone reads the floor of each size */
      ".deck{--u:min(1vw,1.6vh);box-sizing:border-box;width:100vw;max-width:none;height:100dvh;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background-color:var(--seal-blue);color:var(--on-seal-blue);}",
      ".deck-in{position:relative;display:flex;flex-direction:column;box-sizing:border-box;height:100%;}",
      ".deck-grid{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(" + MIX(20) + " 1px,transparent 1.4px);background-size:24px 24px;-webkit-mask-image:linear-gradient(200deg,#000,transparent 58%);mask-image:linear-gradient(200deg,#000,transparent 58%);}",
      ".deck-bar{position:relative;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:flex-end;gap:4px 24px;padding:18px clamp(20px,5vw,96px) 6px;font-size:14px;line-height:22px;}.deck-bar p{margin:0;color:" + MIX(86) + ";font-variant-numeric:tabular-nums;}.deck-acts{display:flex;flex-wrap:wrap;gap:4px 22px;}",
      ".deck-word{padding:2px 0;min-height:26px;background:none;border:0;font:inherit;text-decoration:none;text-underline-offset:4px;cursor:pointer;color:" + LINK + ";}.deck-word:not([disabled]):hover,.deck-word:focus-visible,.way-links a:hover,.way-links a:focus-visible{text-decoration:underline;}.deck-word[disabled]{color:" + MIX(76) + ";text-decoration:none;cursor:default;}",
      ".deck-body{position:relative;flex:1;min-height:0;overflow:auto;display:flex;padding:6px clamp(20px,5vw,96px) 18px;}.deck-slide{width:100%;max-width:calc(var(--u)*88);margin:auto;}",
      ".deck h3{margin:0 0 max(12px,calc(var(--u)*1.5));font-family:'Playfair Display',Georgia,serif;font-size:max(30px,calc(var(--u)*4.1));line-height:1.14;font-weight:700;color:var(--on-seal-blue);text-wrap:balance;}.deck h3:focus{outline:none;}",
      ".deck-lead{margin:0 0 .7em;font-size:max(19px,calc(var(--u)*2.15));line-height:1.42;}.deck-more{margin:0 0 .7em;font-size:max(16px,calc(var(--u)*1.5));line-height:1.5;color:" + MIX(90) + ";}.deck-more .deck-word{color:" + SUN + ";}",
      ".deck-set{display:grid;gap:calc(var(--u)*1.7) calc(var(--u)*2.4);margin:max(14px,calc(var(--u)*1.6)) 0 0;}.deck-set+.deck-more{margin-top:max(18px,calc(var(--u)*2));}.deck-2{grid-template-columns:repeat(2,minmax(0,1fr));}.deck-3{grid-template-columns:repeat(3,minmax(0,1fr));}.deck-4{grid-template-columns:repeat(4,minmax(0,1fr));}.deck-5{grid-template-columns:repeat(5,minmax(0,1fr));}",
      ".deck-set>div{padding-top:calc(var(--u)*.8);border-top:1px solid " + MIX(34) + ";}.deck-set h4{margin:0;font-size:max(17px,calc(var(--u)*1.5));line-height:1.28;font-weight:600;color:var(--on-seal-blue);}.deck-set p{margin:.25em 0 0;font-size:max(15px,calc(var(--u)*1.22));line-height:1.42;color:" + MIX(90) + ";}",
      ".deck-few h4{font-size:max(18px,calc(var(--u)*1.85));}.deck-few p{margin-top:.4em;font-size:max(16px,calc(var(--u)*1.5));}",
      ".deck-n,.deck-set .deck-n{margin:.1em 0 0;font-size:max(20px,calc(var(--u)*1.95));line-height:1.2;font-weight:600;font-variant-numeric:tabular-nums;color:" + SUN + ";}",
      ".deck-set .deck-tools{margin-top:.6em;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:max(13px,calc(var(--u)*1.02));line-height:1.55;color:" + SUN + ";overflow-wrap:anywhere;}",
      ".deck-slide:has(.how-schema){max-width:calc(var(--u)*95);}.deck-slide:has(.how-schema) h3{font-size:max(24px,calc(var(--u)*2.5));margin-bottom:.15em;}.deck-slide .how-lead{margin:0 0 .5em;font-size:max(14px,calc(var(--u)*1.2));}",
      ".deck-slide .how-key{font-size:max(12.5px,calc(var(--u)*1));}.deck-slide .how-says{margin-bottom:.5em;font-size:max(13px,calc(var(--u)*1.08));line-height:1.45;min-height:2.9em;}.deck-slide .how-says .how-code{font-size:.86em;}.deck-slide .how-db h4{font-size:max(14px,calc(var(--u)*1.2));}.deck-slide .how-t{font-size:max(11px,calc(var(--u)*.84));line-height:1.36;}@media screen and (max-width:1000px){.deck-slide .how-t{font-size:12.5px;line-height:1.55;}}.deck-slide .how-t .how-acc{margin-bottom:2px;font-size:1.06em;}.deck-slide .how-foot{margin:.3em 0 0;font-size:max(13px,calc(var(--u)*1));color:" + SUN + ";}",
      ".deck-pairs .deck-n{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 .4em;font-size:max(26px,calc(var(--u)*2.9));line-height:1.15;}.deck-pairs .deck-n span{font-size:max(15px,calc(var(--u)*1.3));font-weight:600;}.deck-pairs .deck-goal{font-weight:600;color:var(--on-seal-blue);}",
      ".deck-tag{display:inline-block;margin-left:.5em;padding:0 .6em;border:1px solid " + MIX(58) + ";border-radius:.8em;font-size:max(12px,calc(var(--u)*.9));font-weight:600;line-height:1.5;vertical-align:.12em;white-space:nowrap;}",
      ".deck-roles{display:grid;grid-template-columns:var(--wide);gap:calc(var(--u)*1.7) calc(var(--u)*2.4);margin:max(14px,calc(var(--u)*1.6)) 0 0;}.deck-role>h4{margin:0 0 .5em;font-size:max(16px,calc(var(--u)*1.35));line-height:1.3;font-weight:700;color:" + SUN + ";}.deck-role>.deck-set{margin:0;}.deck-role h5{display:inline;margin:0;font-size:max(16px,calc(var(--u)*1.32));line-height:1.3;font-weight:600;color:var(--on-seal-blue);}",
      ".deck-results>div>h4{color:" + SUN + ";}.deck-results .deck-n{margin-top:.5em;font-size:max(26px,calc(var(--u)*2.9));color:var(--on-seal-blue);}.deck-results .deck-n+p{margin-top:0;}",
      /* the example pathway: six stages on one line and the pressed course beside them; every size inside it follows its own font size */
      ".deck-slide:has(.way){max-width:calc(var(--u)*95);}.deck-slide:has(.way) h3{font-size:max(24px,calc(var(--u)*2.5));margin-bottom:.2em;}.deck-slide .way-sub{margin:0 0 .7em;}.way{display:grid;grid-template-columns:minmax(0,1fr) calc(var(--u)*21);gap:calc(var(--u)*1.4);font-size:max(11.5px,calc(var(--u)*.97));line-height:1.3;}",
      ".way-board{position:relative;display:grid;grid-template-columns:.92fr .94fr 1.1fr 1.12fr 1.12fr .9fr;gap:.8em;margin:0;padding:0;list-style:none;}.way-board::before{content:\"\";position:absolute;left:8px;right:0;top:7px;height:2px;background:" + SUN + ";}",
      ".way-col{position:relative;display:flex;flex-direction:column;min-width:0;padding-top:22px;}.way-col::before{content:\"\";position:absolute;left:0;top:0;box-sizing:border-box;width:16px;height:16px;border:3px solid " + SUN + ";border-radius:50%;background:var(--seal-blue);}.way p,.way h4,.way h5{margin:0;}",
      ".way h4{font-size:1.2em;line-height:1.16;font-weight:700;color:var(--on-seal-blue);}.way-col>h4{min-height:2.32em;display:flex;align-items:flex-end;}.way-place{margin-top:.2em !important;min-height:2.6em;font-size:.9em;color:" + MIX(88) + ";}",
      ".way-map{min-height:1.75em;font-size:.84em;}.way-map span{display:inline-block;padding:0 .6em;border:1px dashed " + MIX(70) + ";border-radius:.8em;font-weight:600;line-height:1.6;}.way-story{min-height:3.9em;margin-top:.2em !important;}",
      ".way-brings{display:flex;flex-direction:column;align-items:flex-start;gap:.3em;min-height:3.9em;margin:.3em 0 .6em !important;}.way-brings span{padding:.1em .65em;border-radius:.5em;background:" + SUN + ";color:var(--seal-blue);font-size:.9em;font-weight:700;line-height:1.45;}",
      ".way-cards{display:flex;flex-direction:column;gap:.55em;}.way-card{display:flex;flex-direction:column;gap:.18em;width:100%;margin:0;padding:.45em .6em .5em;font:inherit;line-height:1.22;text-align:left;color:var(--on-seal-blue);background:" + MIX(10) + ";border:1px solid " + MIX(30) + ";border-radius:.6em;cursor:pointer;}",
      ".way-card:hover{border-color:" + MIX(64) + ";}.way-card[data-on]{background:" + MIX(19) + ";border-color:" + SUN + ";box-shadow:0 0 0 1px " + SUN + ";}.way-card:focus-visible,.way-links a:focus-visible{outline:2px solid " + SUN + ";outline-offset:2px;}.way-top{display:flex;justify-content:space-between;gap:.4em;font-size:.86em;color:" + MIX(90) + ";}.way-name{font-weight:600;}",
      ".way-chips{display:flex;flex-wrap:wrap;gap:.35em;margin-top:.1em;}.way-chips:empty{display:none;}.way-chip{padding:0 .6em;border:1px solid " + MIX(58) + ";border-radius:.8em;font-size:.84em;font-weight:700;line-height:1.5;}.way-cpl{background:var(--on-seal-blue);border-color:var(--on-seal-blue);color:var(--seal-blue);}.way-adopt{border:1px dashed " + SUN + ";color:" + SUN + ";}.way-why{font-size:.86em;color:" + MIX(90) + ";}",
      ".way-rest{margin-top:.5em !important;font-size:.9em;color:" + MIX(88) + ";}.way-pay{padding:.55em .75em;border-left:3px solid " + SUN + ";background:" + MIX(8) + ";}.way-pay b,.way-pay span{display:block;}.way-pay b{font-size:1.2em;line-height:1.2;}.way-pay span{font-size:.92em;color:" + MIX(90) + ";}",
      ".way-side{display:flex;flex-direction:column;gap:.75em;min-width:0;padding:1em 1.15em;background:" + MIX(13) + ";border:1px solid " + MIX(34) + ";border-radius:.9em;line-height:1.36;}.way-side ul{margin:0;padding-left:1.2em;}.way-side h4{font-size:1.45em;margin-top:-.4em;}",
      ".way-side h5{font-size:1em;font-weight:700;color:" + SUN + ";}.way-code{font-weight:700;color:" + MIX(90) + ";}.way-q{color:" + MIX(88) + ";}.way-links{display:flex;flex-wrap:wrap;gap:.2em 1.1em;margin-top:auto !important;}.way-links a{font-weight:700;text-decoration:none;text-underline-offset:3px;min-height:24px;color:" + LINK + ";}",
      /* one credential and one course: four steps down one line, and the state as it stands today beside the state once every college has adopted */
      ".deck-slide:has(.bridge){max-width:calc(var(--u)*94);}.deck-slide:has(.bridge) h3{margin-bottom:calc(var(--u)*.9);font-size:max(28px,calc(var(--u)*3.5));}.bridge{display:grid;grid-template-columns:minmax(0,1fr) calc(var(--u)*47);gap:calc(var(--u)*3.2);align-items:center;margin-top:calc(var(--u)*1.1);}",
      ".bridge-steps{position:relative;display:grid;gap:calc(var(--u)*1.2);margin:0;padding:0;list-style:none;}.bridge-steps li{position:relative;padding-left:34px;}.bridge-steps li::before{content:\"\";position:absolute;z-index:1;left:0;top:.3em;box-sizing:border-box;width:16px;height:16px;border:2px solid " + SUN + ";border-radius:50%;background:var(--seal-blue);}.bridge-steps li:last-child::before{background:" + SUN + ";}",
      ".bridge-steps li:not(:last-child)::after{content:\"\";position:absolute;left:7px;top:1em;bottom:calc(var(--u)*-1.2 - .6em);width:2px;background:" + MIX(46) + ";}.bridge-steps b{display:block;font-size:max(18px,calc(var(--u)*1.7));line-height:1.25;font-weight:600;}.bridge-steps p{margin:.25em 0 0;text-wrap:pretty;font-size:max(15px,calc(var(--u)*1.24));line-height:1.42;color:" + MIX(90) + ";}.bridge a,.deck-more a{color:var(--on-seal-blue);font-weight:600;text-underline-offset:3px;}",
      ".bridge-maps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(var(--u)*.6) calc(var(--u)*2.2);}.bridge-maps figure{margin:0;}.bridge-maps svg{display:block;width:100%;height:auto;overflow:visible;}.bridge-maps figcaption{font-size:max(15px,calc(var(--u)*1.24));line-height:1.42;color:" + MIX(90) + ";}.bridge-maps figcaption span{display:block;}.bridge-maps .deck-n{margin:0;font-size:max(22px,calc(var(--u)*2.5));}",
      ".bridge-state{fill:" + MIX(10) + ";stroke:" + MIX(44) + ";stroke-width:.9;stroke-linejoin:round;}.bridge-ready{fill:var(--seal-blue);stroke:" + MIX(72) + ";stroke-width:.9;}.bridge-lit{fill:" + SUN + ";}.bridge-end{margin:calc(var(--u)*1.1) 0 0;font-size:max(19px,calc(var(--u)*1.86));line-height:1.35;font-weight:600;text-wrap:balance;}",
      "@media screen and (prefers-reduced-motion:no-preference){.bridge-wave{animation:bridge-light .6s ease-out both;}}@keyframes bridge-light{from{opacity:0;}}",
      /* credit from another college: six moments on one line, and a lit panel behind the ones College Collections already serves */
      ".deck-slide:has(.rev){max-width:calc(var(--u)*94);}.deck-slide:has(.rev) h3{margin-bottom:max(9px,calc(var(--u)*.9));font-size:max(28px,calc(var(--u)*3.5));}.deck-plan{border-style:dashed;}.deck-more .deck-plan,.deck-foot .deck-plan{margin:0 .7em 0 0;}",
      ".rev{position:relative;display:grid;grid-template-columns:minmax(0,8.2fr) minmax(0,9.6fr) minmax(0,25fr) minmax(0,22fr) minmax(0,9.4fr) minmax(0,7.2fr);gap:0 calc(var(--u)*1.8);margin:calc(var(--u)*3) 0 0;padding:calc(var(--u)*2.2) 0 calc(var(--u)*1.8);list-style:none;}.rev p{margin:0;font-size:max(15px,calc(var(--u)*1.24));line-height:1.42;color:" + MIX(90) + ";}",
      ".rev::before{content:\"\";grid-area:1/3/2/6;margin:calc(var(--u)*-2.2) calc(var(--u)*-1.2) calc(var(--u)*-1.8);border:1px solid " + SUN + ";border-radius:calc(var(--u)*1.1);background:color-mix(in srgb," + SUN + " 9%,transparent);}.rev::after{content:\"\";position:absolute;left:0;right:0;top:calc(var(--u)*2.2 + 7px);height:1px;background:" + MIX(46) + ";}",
      ".rev>li{position:relative;z-index:1;grid-area:1/var(--n);padding-top:30px;}.rev>li::before{content:\"\";position:absolute;left:0;top:0;box-sizing:border-box;width:16px;height:16px;border:2px solid " + MIX(70) + ";border-radius:50%;background:var(--seal-blue);}.rev>.rev-cc::before{border-color:" + SUN + ";background:" + SUN + ";}.rev-own p{text-wrap:balance;}.rev-name{display:block;margin-bottom:calc(var(--u)*.6);font-size:max(18px,calc(var(--u)*1.5));line-height:1.2;font-weight:600;}",
      ".rev .rev-from{position:absolute;left:0;top:calc(var(--u)*-2.2);transform:translateY(-50%);padding:.1em .9em;border-radius:1em;background:" + SUN + ";color:var(--seal-blue);font-weight:700;white-space:nowrap;}.rev-one{display:grid;grid-template-columns:calc(var(--u)*10) minmax(0,1fr);gap:calc(var(--u)*1.3);align-items:center;}.rev-one .deck-n{margin:0 0 .35em;font-size:max(21px,calc(var(--u)*2.1));line-height:1.22;color:" + SUN + ";}",
      ".rev-ring{display:block;width:100%;height:auto;}.rev-ring line{stroke:" + MIX(58) + ";stroke-width:.45;}.rev-spot{fill:" + SUN + ";}.rev-core{fill:" + SUN + ";}.rev-ring text{color:var(--seal-blue);fill:currentColor;font-size:9px;font-weight:600;text-anchor:middle;}.rev-ring .rev-id{font-size:10.5px;font-weight:700;}",
      ".life{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:calc(var(--u)*1.4) 0 0;padding:0;list-style:none;}.life-art{display:block;width:100%;height:auto;}.life h4,.life .deck-n,.life ul{margin:0;padding-right:calc(var(--u)*2.2);}.life h4{font-size:max(18px,calc(var(--u)*1.5));line-height:1.3;}.life .deck-n{margin-top:calc(var(--u)*.5);}.life ul{display:grid;gap:calc(var(--u)*.5);margin-top:calc(var(--u)*.6);padding-left:0;list-style:none;font-size:max(15px,calc(var(--u)*1.24));line-height:1.42;color:" + MIX(90) + ";}" +
      ".life-line{fill:none;stroke:" + MIX(58) + ";stroke-width:1.2;}.life-later,.life-sheet,.life-back,.life-open{fill:none;stroke:" + SUN + ";stroke-width:1.6;}.life-later,.life-sheet{stroke-dasharray:5 4;}.life-dot,.life-core{fill:" + SUN + ";}.life-art text{color:var(--seal-blue);fill:currentColor;font-size:15px;font-weight:600;text-anchor:middle;}.life-art .life-id{font-weight:700;}.life-art .life-new{color:var(--on-seal-blue);font-size:19px;font-weight:700;}.life .deck-tag{vertical-align:.15em;}.life .deck-plan{margin:0 0 0 .5em;}.life a{color:" + LINK + ";font-weight:600;text-decoration:none;}.life a:hover,.life a:focus-visible{text-decoration:underline;}" +
      ".rev-why{grid-template-columns:repeat(2,minmax(0,1fr));}.rev-way{margin:calc(var(--u)*.7) 0 0;}.rev-way>b{display:block;font-weight:600;color:var(--on-seal-blue);}.rev-why{display:grid;gap:calc(var(--u)*.55);margin:calc(var(--u)*.7) 0 0;padding:0;list-style:none;font-size:max(15px,calc(var(--u)*1.24));line-height:1.35;}.rev-why li{position:relative;padding-left:20px;}.rev-why li::before{content:\"\";position:absolute;left:0;top:.42em;box-sizing:border-box;width:9px;height:9px;border:1.5px solid " + SUN + ";border-radius:50%;background:" + SUN + ";}.rev-why .rev-next::before{background:none;border-style:dashed;}.rev-why b{font-weight:600;}.rev-why li>span:not(.deck-tag){display:block;color:" + MIX(90) + ";font-size:.94em;}",
      ".rev-one b{font-weight:600;color:var(--on-seal-blue);white-space:nowrap;}.rev a,.doors a{color:" + LINK + ";font-weight:600;text-decoration:none;white-space:nowrap;}.rev a:hover,.rev a:focus-visible,.doors a:hover,.doors a:focus-visible{text-decoration:underline;text-underline-offset:3px;}.rev-end{margin:max(24px,calc(var(--u)*1.9)) 0 0;font-size:max(19px,calc(var(--u)*1.86));line-height:1.35;font-weight:600;}",
      /* three lit doorways on one floor; the one still planned is dashed */
      ".doors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--u)*2.6);margin:calc(var(--u)*2) calc(var(--u)*2.4) 0;}.doors>section{display:flex;flex-direction:column;align-items:center;box-sizing:border-box;padding:calc(var(--u)*4.6) calc(var(--u)*2.4) calc(var(--u)*2.2);text-align:center;border:1px solid " + MIX(58) + ";border-bottom:0;border-radius:calc(var(--u)*13) calc(var(--u)*13) 0 0/calc(var(--u)*9) calc(var(--u)*9) 0 0;background:linear-gradient(0deg," + MIX(26) + ",transparent 82%);}.doors>.doors-plan{border-style:dashed;}",
      ".deck-slide:has(.doors) .deck-lead,.deck-slide:has(.rev) .deck-more,.rev p,.rev-why span,.rev-end{text-wrap:pretty;}.doors h4{max-width:10.5em;}.doors h4,.doors-floor h4{margin:0;font-size:max(18px,calc(var(--u)*1.85));line-height:1.25;font-weight:600;text-wrap:balance;}.doors p{margin:.55em 0 0;font-size:max(16px,calc(var(--u)*1.36));line-height:1.45;color:" + MIX(92) + ";text-wrap:pretty;}.doors .deck-plan{margin:.6em 0 0;}.doors-floor{padding:calc(var(--u)*1.2) calc(var(--u)*2.4) calc(var(--u)*1.3);border-radius:calc(var(--u)*.5);background:" + SUN + ";text-align:center;}.doors-floor h4,.doors-floor p{color:var(--seal-blue);}.doors-floor h4{font-weight:700;}.doors-floor p{margin:.2em 0 0;font-size:max(16px,calc(var(--u)*1.36));line-height:1.4;}",
      ".deck-line{position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0 calc(var(--u)*1.5);margin:calc(var(--u)*2.6) 0 calc(var(--u)*2);padding:0;list-style:none;}.deck-line::before{content:\"\";position:absolute;left:0;right:0;top:7px;height:1px;background:linear-gradient(90deg," + SUN + "," + MIX(46) + " 12%," + MIX(46) + " 88%," + SUN + ");}",
      ".deck-line li{position:relative;padding-top:30px;}.deck-line li::before{content:\"\";position:absolute;left:0;top:0;box-sizing:border-box;width:15px;height:15px;border:1.5px solid " + SUN + ";border-radius:50%;background:var(--seal-blue);}.deck-line b{display:block;font-size:max(18px,calc(var(--u)*1.85));line-height:1.25;font-weight:600;}.deck-line span{display:block;margin-top:.4em;font-size:max(15px,calc(var(--u)*1.25));line-height:1.42;color:" + MIX(90) + ";}.deck-line .deck-who{margin:.2em 0 0;color:" + SUN + ";}",
      ".deck-figs h4{font-size:max(26px,calc(var(--u)*3.1));line-height:1.15;font-variant-numeric:tabular-nums;}.deck-foot{margin:calc(var(--u)*1.8) 0 0;font-size:max(14px,calc(var(--u)*1.1));line-height:1.5;color:" + MIX(86) + ";}",
      ".deck-in:fullscreen{background-color:var(--seal-blue);color:var(--on-seal-blue);}.deck-list{position:relative;z-index:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 40px;max-height:60vh;overflow:auto;margin:6px clamp(20px,5vw,96px) 0;padding:16px 20px;background:var(--seal-blue);border:1px solid " + MIX(34) + ";border-radius:10px;font-size:15px;line-height:22px;}.deck-list[hidden],.deck-note[hidden]{display:none;}.deck-list h4{margin:0 0 6px;font-size:15px;color:" + SUN + ";}.deck-list ol{margin:0;padding-left:28px;}.deck-list .deck-word{text-align:left;}.deck-list [aria-current]{font-weight:700;color:" + SUN + ";}",
      ".deck-note{position:relative;margin:0 clamp(20px,5vw,96px) 12px;padding:12px 18px;background:" + MIX(13) + ";border:1px solid " + MIX(34) + ";border-radius:10px;font-size:16px;line-height:1.5;}.way-more{padding:0;min-height:24px;color:" + SUN + ";}",
      "@media screen and (max-width:620px){.deck-list{grid-template-columns:minmax(0,1fr);}}",
      "@media screen and (min-width:1001px) and (max-width:1160px){.deck-body:has(.way){padding-top:0;padding-bottom:6px;}.deck-slide:has(.way) h3{margin-bottom:0;}.deck-slide .way-sub{margin-bottom:.35em;}}",
      ".deck-gone{position:relative;height:2px;margin:0 clamp(20px,5vw,96px) 18px;background:" + MIX(24) + ";}.deck-gone i{display:block;height:2px;background:" + SUN + ";transition:width .25s ease;}.deck button:focus-visible,.deck a:focus-visible,.deck-body:focus-visible{outline:2px solid " + SUN + ";outline-offset:3px;}",
      "@media screen and (max-width:1000px){.way,.deck-slide:has(.way),.deck-slide:has(.bridge){max-width:none;}.bridge{grid-template-columns:minmax(0,1fr);gap:26px;}.bridge-steps{gap:18px;}.bridge-steps li:not(:last-child)::after{bottom:-24px;}.bridge-maps{gap:6px 20px;}.way{grid-template-columns:minmax(0,1fr);gap:20px;font-size:15px;}.way-board{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 18px;}.way-board::before{display:none;}.way-col>h4,.way-place,.way-map,.way-story,.way-brings{min-height:0;}.deck-3,.deck-4,.deck-5{grid-template-columns:repeat(2,minmax(0,1fr));}.deck-set{gap:16px 28px;}.deck-slide{max-width:none;margin:0;}.deck-line{grid-template-columns:minmax(0,1fr);gap:16px;}.deck-line li{padding:0 0 0 30px;}.deck-line li::before{top:6px;}.deck-line::before{top:8px;bottom:8px;left:7px;right:auto;width:1px;height:auto;background:" + MIX(46) + ";}}",
      "@media screen and (max-width:760px){.life{grid-template-columns:minmax(0,1fr);gap:30px;}.life h4,.life .deck-n,.life ul{padding-right:0;}}" +
      "@media screen and (max-width:1000px){.deck-slide:has(.rev){max-width:none;}.rev{grid-template-columns:minmax(0,1fr);gap:24px;margin-top:20px;padding:0 0 0 34px;}.rev>li{grid-area:auto/1;grid-row:var(--n);padding-top:0;}.rev>li::before{left:-34px;top:3px;}.rev::before{grid-area:3/1/6/2;margin:-6px -14px 0 -46px;border-radius:12px;}.rev::after{left:7px;right:auto;top:10px;bottom:10px;width:1px;height:auto;}.rev-name{margin-bottom:4px;}.rev-cc:nth-child(3){margin-top:48px;}.rev-cc:nth-child(5){margin-bottom:18px;}.rev .rev-from{left:-34px;top:-40px;transform:none;}.rev-one{grid-template-columns:150px minmax(0,1fr);}.doors{gap:14px;margin:20px 12px 0;}.doors>section{padding:40px 14px 22px;}.doors-floor{padding:14px 18px 16px;}}",
      "@media screen and (max-width:620px){.deck-roles{grid-template-columns:minmax(0,1fr);gap:26px;}.rev-one{grid-template-columns:minmax(0,1fr);}.rev-ring{width:190px;}.doors{grid-template-columns:minmax(0,1fr);gap:18px;}.doors>section{padding:34px 26px 18px;border-bottom:4px solid " + SUN + ";border-radius:50% 50% 0 0/72px 72px 0 0;}.doors>.doors-plan{border-bottom-style:solid;}.doors-floor{margin-top:18px;}.way-board{grid-template-columns:minmax(0,1fr);}.deck-2,.deck-3,.deck-4,.deck-5{grid-template-columns:minmax(0,1fr);}.deck-bar{justify-content:flex-start;padding-top:14px;padding-bottom:12px;}}",
      "@media (prefers-reduced-motion:reduce){.deck-gone i{transition:none;}}",
      "#commons-deck-print{display:none;}",
      "@media print{@page{size:1280px 720px;margin:0;}html.deck-prints,html.deck-prints body{margin:0;padding:0;background:none;}html.deck-prints body>*:not(#commons-deck-print){display:none !important;}html.deck-prints #commons-deck-print{display:block;}",
      "#commons-deck-print .deck-page{--u:11.52px;display:flex;width:1280px;height:720px;padding:34px 64px;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact;}#commons-deck-print .deck-page:last-child{break-after:auto;}",
      "#commons-deck-print .deck-slide{max-width:calc(var(--u)*88);margin:auto;}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") n.textContent = attrs[k]; else if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { if (k) n.appendChild(k); });
    return n;
  }
  function lead(t) { return t ? el("p", { class: "deck-lead", text: t }) : null; }
  function more(t) { return t ? el("p", { class: "deck-more", text: t }) : null; }
  function upper(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : ""; }
  /* pairs: [name, line]; wide: how many stand side by side on a computer */
  function set(pairs, wide, cls) {
    return el("div", { class: "deck-set deck-" + wide + (pairs.length < 5 ? " deck-few" : "") + (cls ? " " + cls : "") }, pairs.map(function (p) { return el("div", {}, [el("h4", { text: p[0] }), p[3] ? el("p", { class: "deck-n", text: p[3] }) : null, p[1] ? el("p", { text: p[1] }) : null, p[2] || null]); }));
  }
  /* The words the deck alone holds, each written once. The vision's words, the procedures and the cards' lines come from their own files. */
  var STORY = {
    names: { crs: "Credit recommendations" },   /* a slide has the room the card's face lacks */
    credentials: "Each exhibit carries one or more recommendations of credit for prior learning (CPL), and each college decides the credit it awards.",
    bridge: { title: "Courses connected to credentials for equal access",
      lead: "We connect instructional data to credential data so that a student\u2019s credential earns the same credit at every college that teaches the course.",
      law: "State law has colleges accept each other\u2019s transcribed credit for prior learning, and the shared ID shows the match.", end: "Students get equal access throughout the system." },
    /* The life of an M-ID (Sam, 2026-12-27): "bot how it takes shape currently and is used and how in the future it is envisioned as the model curricula reference to submit a new CIDx
       application." The last part is a goal the Academic Senate would decide, so it is tagged Envisioned and never Planned. Each part: its name, its tag, and what is true of it. */
    lifecycle: { title: "The life of an M-ID", lead: "One reference for local courses today, and the model curriculum for a future C-IDx.",
      shape: ["Takes shape", "Today", ["Descriptions and learning outcomes gather under it, from the outlines college faculty wrote."]],
      use: ["In use", "Today", ["A student can bring it to any college that teaches the course and ask for credit.", "It is evidence for the evaluator, and it promises no transfer.", "Feedback from colleges refines it."]],
      next: ["Model curriculum", "Envisioned", ["Discipline faculty shape the joined description and outcomes into one course descriptor, the paper behind a C-IDx.", "They submit it for a C-IDx, the C-ID that community college faculty develop and review for career education.", "With the Academic Senate\u2019s approval, the C-IDx takes the M-ID\u2019s place, and a course approved for it counts with no new review."]],
      end: "College faculty wrote every course an M-ID joins, and faculty would carry it to a C-IDx." },
    /* Credit from another college (Sam, 2026-12-27). The review is planned; the list behind it stands today, and the slide says which is which. */
    review: { title: "One shared course list behind every credit decision",
      lead: "A student who brings courses from another college will get a clear answer on each one.",
      planned: "The review of credit from another college, with the Chancellor\u2019s Office Digital Center as a planned partner.",
      own: "The college\u2019s own system", from: "From College Collections today", done: ["Already approved", "A course with an approved C-ID counts with no new review."],
      open: ["No C-ID", "An evaluator weighs the evidence."], left: "Program requirements show which classes are still needed.",
      end: "Evaluators give their time to the courses that have no approval yet." },
    /* Each door: its name, the words under it with the names that open a page, and a tag where it is still to come. */
    doors: { title: "Three doors to one shared course list", lead: "A student will be able to start from any of the three, with the same courses behind each one.",
      of: [["Learning outside college", ["A student adds training, certifications and other learning on ", ["Credit for Being You", "https://creditforbeingyou.org/"], " and asks a college for credit. Colleges record the credit on the ", ["MAP platform", "https://map.rccd.edu/"], "."]],
        ["A course at another college", ["A student will bring a transcript. A course with an approved C-ID counts with no new review, and an evaluator will see the evidence for the rest. The Chancellor\u2019s Office Digital Center is a planned partner."], "Planned"],
        ["The program it counts toward", [["CPL Pathways", "#cpl-pathways"], " shows a college\u2019s programs, the courses each one asks for and where prior learning can count toward them."]]],
      floor: "One shared course list", under: "College Collections joins the same course across colleges under one shared ID, with its descriptions, learning outcomes and programs." },
    results: "The work of college CPL teams, faculty and counselors across the system",
    close: { title: "Bringing Vision 2030 together", lead: "College Collections does the heavy lifting from records colleges already keep, so colleges save time and more students finish.",
      steps: [["Align our investments", "Connect CCCStart, COCI, the Career Passport, the Credential Registry, eTranscript California and the planned review of credit from another college to one shared layer."],
        ["Scale what works", "Grow CPL Finder with N2N from the Santiago Canyon and American River pilot to colleges statewide, so apprenticeship learning becomes credit and completions."],
        ["Share the stewardship", "Set light-touch governance for the shared lists, so credit from another college rests on evidence already gathered and no college takes on a new review."],
        ["Measure the gains", "Track completions and the funding that follows them, so leadership can see what the shared layer unlocks."]],
      thanks: "With thanks to the faculty, curriculum committees and CPL teams whose work fills every page." },
    appendix: "Procedures, safeguards, governance and the database, for the teams that build and review College Collections."
  };
  /* What a presenter may say beside each slide of the story, behind the word Notes. The slides themselves carry no more than they show. */
  var NOTES = {
    cover: "College Collections gathers what California\u2019s community colleges teach, and what it can count for, in one place that anyone can use.",
    vision: "Read the vision aloud, then pause. The rest of the deck shows the work that is already carrying it.",
    reach: "Beacon Economics made this estimate of the Californians who could benefit. For many of them, credit for what they already know is the reason to start.",
    people: "Name the people in the room who did this work. Every record here began with a faculty member, a curriculum committee or a CPL team.",
    programs: "Each card sets the raw total beside what it comes down to. The courses show the point: many local names, far fewer common courses, and no college loses its own title.",
    bridge: "This is the reason for the whole collection. C-ID has no course in Linux, so the shared ID here is an M-ID. It asks only that courses be similar enough for credit for prior learning, so it promises no transfer and waits on no transfer approval. State law now has each community college accept the credit another has transcribed, and the shared ID shows which course it matches. This is one example; the same path is open to every credential.",
    lifecycle: "The first two parts are true today. College Collections builds an M-ID from public records, only where no C-ID or common course number exists, and colleges use it for credit for prior learning. It promises no transfer. The last part is a goal: the joined description is live, the shared outcomes are still being brought together, and the Academic Senate would decide on any C-IDx. CSU and UC take no part in a C-IDx, so it waits only on community college faculty. Each college then submits its own course for it. In the Academic Senate\u2019s handbook the paper for one course is a course descriptor, and a model curriculum covers a whole certificate or degree.",
    review: "A course with an approved C-ID has already been through review, and the Academic Senate\u2019s handbook has colleges with that C-ID accept it, so nobody approves it again. Evaluators look at the courses that have no C-ID. There the shared M-ID puts the descriptions and learning outcomes in front of them, and credit for prior learning already approved at one or more colleges strengthens the case for the M-ID as a common course reference. An M-ID is a reference for credit for prior learning and promises no transfer, so here it is evidence for the evaluator. The review itself is planned, and the Chancellor\u2019s Office Digital Center is a planned partner. The student\u2019s record stays in the college\u2019s own system throughout.",
    doors: "Start at the floor: one list of courses, each under its shared ID. The first and third doors are open today. The middle one is planned, with the Chancellor\u2019s Office Digital Center as a planned partner.",
    credentials: "These lists hold what people bring with them. Each college still decides the credit it awards.",
    systems: "Each of these systems belongs to the agency that runs it. A tag marks one that is still on its way. eTranscript California and ASSIST are here for what they could bring to a credit review; College Collections holds no records from either one today.",
    partners: "The path continues past the college, to transfer, to a career and to the apprentice who already did the learning.",
    pathway: "One student, one college, from high school to a bachelor\u2019s degree. Press a course to open its outcomes, its common course and its credit.",
    steps: "The first four steps gather and the last three bring people to a shared answer. A person makes every decision that counts.",
    figures: "These are the colleges\u2019 results. Start with the students, then the colleges that made it possible.",
    close: "Four things leadership can align, scale, steward and measure. Colleges are asked for nothing new: the work here starts from records they already keep. The review of credit from another college is planned, with the Chancellor\u2019s Office Digital Center as a planned partner.",
    schema: "The solid tables are in use today and the dashed ones are planned. A transcript stays in the reviewing college\u2019s own system. The shared side would hold the decision about a course and its reason, with nothing about the student.",
    governance: "Partners who build the shared lists would each hold a named role. The roles are a draft until the partners agree to them."
  };
  /* The systems and partners a student's record passes through, by role. A tag stands only where a system is not fully in use. */
  var PARTNERS = [
    { role: "Student entry and records", wide: 1, of: [
      ["CCCStart", "The new application to California\u2019s community colleges, taking over from CCCApply as districts move in waves through June 2027.", "Rolling out"],
      ["eTranscript California", "The statewide exchange that sends electronic transcripts among participating community college, California State University (CSU), University of California (UC) and other campuses. It could bring a student\u2019s earlier courses to a credit review."],
      ["Credit for Being You", "The student portal for adding prior learning, seeing matches and asking a college for credit."],
      ["Mapping Articulated Pathways (MAP) platform", "The platform where colleges record credit for prior learning (CPL), and the nightly source of the exhibits and credit recommendations here."]] },
    { role: "Curriculum and pathways", wide: 2, of: [
      ["Chancellor\u2019s Office Curriculum Inventory (COCI)", "The statewide record of courses and programs, a main source for College Collections, now taking course outlines as structured data.", "Modernizing"],
      ["C-ID and Common Course Numbering", "Shared identifiers for comparable courses: C-ID from the Academic Senate, and Common Course Numbering led by the Chancellor\u2019s Office with faculty workgroups.", "Numbering rolling out"],
      ["Program Pathways Mapper", "Program maps, begun at Bakersfield College, that lay out courses term by term and can mark credit for prior learning."],
      ["California Virtual Campus", "Online classes at one college opened to students at another, linked from the course cards in CPL Pathways."],
      ["ASSIST", "The official system for course transfer from the community colleges to CSU and UC. Its agreements, and the requirements each course meets, could be evidence in a credit review."],
      ["Chancellor\u2019s Office Digital Center", "The Digital Center for Innovation, Transformation and Equity, a planned partner in the review of credit from another college.", "Planned"]] },
    { role: "Transfer and careers", wide: 1, of: [
      ["CSU Transfer Planner", "A free CSU tool for community college students to track their courses against CSU transfer requirements."],
      ["California Career Passport", "A secure digital record of a person\u2019s education, skills and credit for prior learning, controlled by that person. The passport itself is expected in 2027.", "Website live"],
      ["California Credential Registry", "A Chancellor\u2019s Office registry of credentials in a shared format that other systems can read, with support from Credential Engine.", "Forthcoming"],
      ["Cradle-to-Career Data System", "The state\u2019s linked data on education and work, and a partner in the Career Passport."]] },
    { role: "Artificial intelligence (AI) and apprenticeship", wide: 1, of: [
      ["CPL Finder with N2N", "An AI-assisted tool that finds journeyworkers who completed an apprenticeship, so colleges can award the credit, certificates and completions they earned. Santiago Canyon College leads the pilot, and American River College is next.", "Pilot"],
      ["LAUNCH Apprenticeship Network", "A network that helps community colleges and employers start registered apprenticeships and works with the MAP platform on credit for prior learning."],
      ["American Council on Education (ACE)", "College credit recommendations for military and workplace training, which reach this collection through the MAP platform."]] }
  ];
  /* The page's cards on two slides: what colleges teach, and what people bring to it. A card with no place here joins the second. */
  var TAUGHT = ["programs", "subjects", "courses", "slos", "course_slos", "plos", "program_plos", "ppm"];
  function cardsOf(o, taught) {
    return o.cards().filter(function (c) { return (TAUGHT.indexOf(c.key) >= 0) === taught; }).map(function (c) { return [STORY.names[c.key] || c.name, c.line, null, countOf(o, c)]; });
  }
  function comma(n) { return n.toLocaleString("en-US"); }
  function month(v) { return new Date(v).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "America/Los_Angeles" }); }
  function dated(v) { return new Date(v).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" }); }
  /* A card's count: the published one, the same for everyone, else the one a signed-in list counted. Never a part of a list (40+). */
  function countOf(o, c) { var n = ((o.deck || {}).cards || {})[c.key]; return typeof n === "number" ? comma(n) : /^[\d,]+$/.test(c.count || "") ? c.count : ""; }
  function figure(r) { return r.unit !== "dollars" ? comma(Math.round(r.n)) : r.n >= 1e9 ? "$" + (r.n / 1e9).toFixed(2) + " billion" : "$" + Math.round(r.n / 1e6) + " million"; }
  /* A raw total beside what it has been brought down to, as the publish counted them (kb/_build_deck_numbers.py). */
  function pairs(list) {
    return el("div", { class: "deck-set deck-3 deck-pairs" }, list.map(function (p) {
      return el("div", { "data-pair": p.id }, [el("h4", { text: p.name }), p.raw ? el("p", { text: comma(p.raw) + " " + p.raw_says + ", " + p.joins }) : null,
        el("p", { class: "deck-n" }, [document.createTextNode(comma(p.n)), el("span", { text: p.says })]), p.detail ? el("p", { text: p.detail }) : null, p.target ? el("p", { class: "deck-goal", text: "Target: " + p.target }) : null]);
    }));
  }
  function results(o) {
    var D = ((o.deck || {}).outcomes || []), N = ((o.numbers || {}).rows || []);
    function one(L, id) { return L.filter(function (r) { return r.id === id && typeof r.n === "number"; })[0]; }
    return [["Students", one(D, "students"), one(D, "units"), one(D, "savings")], ["Colleges", one(D, "active_colleges"), one(D, "transcribed"), one(N, "colleges")], ["System", one(D, "impact"), one(N, "outcomes"), one(N, "links")]]
      .map(function (g) { return [g[0], g.slice(1).filter(Boolean)]; }).filter(function (g) { return g[1].length; });
  }
  function roles(list, wide) {
    return el("div", { class: "deck-roles", style: "--wide:" + wide }, list.map(function (g) {
      return el("section", { class: "deck-role" }, [el("h4", { text: g.role }), el("div", { class: "deck-set deck-" + g.wide }, g.of.map(function (x) {
        return el("div", {}, [el("h5", { text: x[0] }), x[2] ? el("span", { class: "deck-tag" + (x[2] === "Planned" ? " deck-plan" : ""), text: x[2] }) : null, el("p", { text: x[1] })]);
      }))]);
    }));
  }
  /* The checks slide tells this one by its schedule, so the Security slide leaves it out (Sam's brief, 2026-12-26: "dedupe overlap with Security"). */
  var TOLD_BY_SCHEDULE = ["Vulnerability monitoring"];
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0] || { steps: [] }; }
  function kidsOf(slide) { return typeof slide.kids === "function" ? slide.kids() : slide.kids; }   /* the two slides of cards read their counts when they are shown */
  /* The slides in order, from the vision to the technical. A slide whose words or figures are not there is left out, never shown empty. */
  /* One student's way through one college's courses (Sam, 2026-12-26). The picks stand in kb/reference/deck_pathway_example.json; every title,
     unit, count and common course is read from the record at each publish (kb/_build_deck_example.py). A press on a course fills the panel. */
  function many(n, one, more) { return n + " " + (n === 1 ? one : more); }
  function exam(c) { return c.exam.replace(/ and Composition$| and Politics$/, "").replace("United States", "U.S."); }
  function plain(t) { return t.replace(/^FIW /, "").replace(/^.*: (?!AWS)/, "").replace(/: AWS.*$/, ""); }
  /* The credential a chip rests on, in one short line; none where it only repeats the course's own name. */
  function reason(c) { var n = (c.name || c.title).toLowerCase(), t = c.area ? exam(c) : c.cpl.length ? plain(c.cpl[0]) : c.adopters ? plain(c.adopt) + ", at " + many(c.adopters, "college", "colleges") : ""; return n.indexOf(t.toLowerCase()) >= 0 || (!c.area && c.cpl.length && t.split(" ").some(function (x) { return x.length > 5 && n.indexOf(x.toLowerCase()) >= 0; })) ? "" : t; }
  /* The learning outcomes of its courses, asked for once when the deck opens, so a printed slide holds them too. No answer, no outcomes block. */
  function learn(o) {
    var W = o.example; if (!W || W.asked || !o.outcomes || !(W.columns || []).length) return;
    W.asked = o.outcomes(W.college, [].concat.apply([], W.columns.map(function (c) { return (c.courses || []).map(function (x) { return x.code; }); }))).then(function (got) { W.learned = got; }, function () {});
  }
  function pathway(o, W) {
    var board = null, wrap = el("div", { class: "way" }), side = el("aside", { class: "way-side", "aria-live": "polite", "aria-label": "Course details" }), on = null, first = null;
    function part(h, kids) { return el("div", {}, [el("h5", { text: h })].concat(kids)); }
    function list(L) { return el("ul", {}, L.map(function (t) { return el("li", { text: t }); })); }
    /* a map still to come is not shown as one */
    function mapped(col) { return !!col.map && !/to come/i.test(col.map); }
    /* the rest of a list, one press away; paper says how many more there are */
    function rest(L) {
      if (o.paper) return el("p", { class: "way-q", text: L.length + " more" });
      var b = el("button", { type: "button", class: "deck-word way-more", "aria-expanded": "false", text: L.length + " more" });
      b.addEventListener("click", function () { var u = b.previousSibling; L.forEach(function (t) { u.appendChild(el("li", { text: t })); }); var next = u.children[u.children.length - L.length]; next.setAttribute("tabindex", "-1"); b.parentNode.removeChild(b); next.focus(); });
      return b;
    }
    function out(t, href) { return el("a", { href: href, target: "_blank", rel: "noopener", text: t }); }
    function show(c, col, b) {
      if (on) on.removeAttribute("data-on"); on = b; b.setAttribute("data-on", ""); if (!o.paper) board.querySelectorAll(".way-card").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); side.textContent = "";
      var S = (W.learned || {})[c.code], m = c.common;
      [el("p", { class: "way-code", text: c.code + (c.units ? ", " + many(c.units, "unit", "units") : ", noncredit") }), el("h4", { text: c.name || c.title }),
        c.name && c.name !== c.title ? el("p", { class: "way-q", text: "College title: " + c.title }) : null,
        c.area ? part("Credit for prior learning", [list([exam(c) + ": " + c.area])]) : c.cpl.length ? part("Credit for prior learning", [list(c.cpl.slice(0, 3))]) :
          c.adopters ? part("Ready to adopt", [el("p", { text: c.adopt + ", already credited at " + many(c.adopters, "college", "colleges") })]) : null,
        S && S.said.length ? part("Student learning outcomes", [list(S.said.slice(0, 4)), S.said.length > 4 ? rest(S.said.slice(4)) : null]) : null,
        S && S.aims.length ? part("Objectives", [list(S.aims.slice(0, 3)), S.aims.length > 3 ? rest(S.aims.slice(3)) : null]) : null,
        m ? part(m.colleges > 1 ? "Common course" : "M-ID", [el("p", {}, [el("b", { text: m.id }), document.createTextNode(" " + m.title)]), el("p", { class: "way-q", text: (m.colleges > 1 ? "Taught at " + m.colleges + " colleges" : "Taught at " + W.college.replace(/ College$/, "") + " only so far") +
          (c.twins.length ? ", with " + c.twins.slice(0, 3).join(", ") + (c.twins.length > 3 ? " and " + (c.twins.length - 3) + " more" : "") : "") })]) : null,
        mapped(col) ? part("Program map", [el("p", { text: "Program Pathways Mapper, " + col.map })]) : null,
        c.transfers ? part("Transfer", [el("p", { text: "Transfers to " + c.transfers })]) : null,
        el("p", { class: "way-links" }, [S && S.at ? out("Course syllabus", S.at) : null, c.cvc ? out("California Virtual Campus", "https://search.cvc.edu/") : null, c.transfers ? out("ASSIST", "https://assist.org/") : null,
          col.program && !o.paper ? el("a", { href: "#cpl-pathways/college/" + encodeURIComponent(W.college), text: "CPL Pathways" }) : null])
      ].forEach(function (k) { if (k) side.appendChild(k); });
      /* beside the stages on a wide screen and on paper; right under the pressed course on a phone */
      if (!o.paper && window.matchMedia && window.matchMedia("(max-width:1000px)").matches) b.parentNode.insertBefore(side, b.nextSibling); else wrap.appendChild(side);
    }
    function card(c, col) {
      var b = el(o.paper ? "div" : "button", o.paper ? { class: "way-card" } : { type: "button", class: "way-card", "aria-pressed": "false" }, [
        el("span", { class: "way-top" }, [el("b", { text: c.code }), el("span", { text: c.units ? many(c.units, "unit", "units") : "noncredit" })]), el("span", { class: "way-name", text: c.name || c.title }),
        el("span", { class: "way-chips" }, [[c.area || c.cpl.length, "CPL", "cpl"], [!c.area && !c.cpl.length && c.adopters, "Adopt", "adopt"], [c.cvc, "CVC", "link"], [c.transfers, "ASSIST", "link"]].map(function (x) {
          return x[0] ? el("span", { class: "way-chip way-" + x[2], text: x[1] }) : null; })), reason(c) ? el("span", { class: "way-why", text: reason(c) }) : null]);
      b.addEventListener("click", function () { show(c, col, b); });
      if (c.code === W.open || !first) first = [c, col, b];
      return b;
    }
    board = el("ol", { class: "way-board" }, W.columns.map(function (col) {
      var rest = col.courses_in_all ? many(col.courses_in_all - col.courses.length, "more course", "more courses") + ", " + (col.with_cpl === col.courses_in_all ? "all with CPL" : col.with_cpl + " of " + col.courses_in_all + " with CPL") : col.more;
      return el("li", { class: "way-col way-" + col.id }, [el("h4", { text: col.stage }), el("p", { class: "way-place", text: col.place }), W.columns.some(mapped) ? el("p", { class: "way-map" }, [mapped(col) ? el("span", { text: "PPM map " + col.map }) : null]) : null,
        el("p", { class: "way-story", text: col.story + (col.courses_in_all && col.with_cpl === col.courses_in_all ? " All " + col.courses_in_all + " major courses carry CPL." : "") }), el("p", { class: "way-brings" }, col.brings.map(function (t) { return el("span", { text: t }); })),
        el("div", { class: "way-cards" }, (col.courses || []).map(function (c) { return card(c, col); }).concat((col.jobs || []).map(function (j) { return el("p", { class: "way-pay" }, [el("b", { text: j.n }), el("span", { text: j.says })]); }))),
        rest ? el("p", { class: "way-rest", text: rest }) : null]);
    }));
    wrap.appendChild(board); show(first[0], first[1], first[2]);
    if (W.asked && !W.learned) W.asked.then(function () { if (W.learned && on) on.click(); });
    return [el("p", { class: "deck-more way-sub", text: W.sub }), wrap];
  }
  /* One credential and one course, from the local courses to every college that teaches it (Sam, 2026-12-27: "in the end, all colleges with intro to
     networking adopt the exhibit and now students get equal access throughout the system"). Every figure comes from the file counted at publish
     (kb/_build_deck_bridge.py); a figure it could not count takes its sentence with it. */
  function bridge(o, B) {
    var M = B.map, NS = "http://www.w3.org/2000/svg", W = STORY.bridge;
    function link(text, href) { return o.paper ? document.createTextNode(text) : el("a", { href: href, text: text }); }
    function shape(tag, attrs) { var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); }); return n; }
    function step(name, says) { says = says.filter(Boolean); return says.length ? el("li", {}, [el("b", { text: name }), el("p", {}, says.map(function (t, i) { return typeof t === "string" ? document.createTextNode((i && typeof says[i - 1] === "string" ? " " : "") + t) : t; }))]) : null; }
    /* a ring is a college that teaches the course; a light is one that awards the credit */
    function state(goal, says) {
      var s = shape("svg", { viewBox: "-4 -4 " + (M.wide + 8) + " " + (M.high + 8), role: "img", "aria-label": says });
      s.appendChild(shape("path", { "class": "bridge-state", d: M.outline }));
      M.dots.forEach(function (p) { s.appendChild(shape("circle", { "class": "bridge-ready", cx: p[0], cy: p[1], r: 3.3 })); });
      M.dots.forEach(function (p) { if (goal || !p[2]) s.appendChild(shape("circle", { "class": "bridge-lit" + (p[2] ? " bridge-wave" : ""), cx: p[0], cy: p[1], r: 3.7, style: p[2] ? "animation-delay:" + (700 + 45 * p[2]) + "ms" : null })); });
      return s;
    }
    function side(when, goal, n, says) { return el("figure", {}, [state(goal, "Map of California. " + when + ": " + n + " " + says + "."), el("figcaption", {}, [el("span", { text: when }), el("span", { class: "deck-n", text: n }), el("span", { text: says })])]); }
    return [lead(W.lead), el("p", { class: "deck-more" }, [document.createTextNode("One example of many: "), link(B.credential, "#commons/lists/credentials/" + encodeURIComponent(B.credential)), document.createTextNode(" and " + B.course + ".")]),
      el("div", { class: "bridge" }, [el("ol", { class: "bridge-steps" }, [
        step("One shared ID", [link(B.id_kind + " " + B.id, "#commons/lists/courses/" + encodeURIComponent(B.id)), " joins " + comma(B.courses) + " local courses at " + comma(B.colleges) + " colleges, under " + comma(B.titles) + " titles.", B.id_kind !== "M-ID" ? "An M-ID does this where no C-ID or common course number exists." : (B.no_cid ? "No C-ID or common course number covers this course, so it" : "It") + " has an M-ID, for credit for prior learning only.", W.law]),
        step("One shared outline", [B.names_credential ? "Faculty wrote the statewide description, and it prepares students for this exam." : "", B.outcomes ? "Learning outcomes are collected from " + comma(B.outcomes) + " of the " + comma(B.courses) + " courses" + (B.names_credential ? ", and one shared set comes next." : ". One shared description and one shared set of outcomes come next.") : ""]),
        step("Skills matched to outcomes", B.skills ? [B.issuer + " publishes " + B.skills.length + " skill areas for the exam. Each is matched to course outcomes with a confidence score, and faculty verify every match.", B.illustrative ? "The first scores are illustrative." : ""] : []),
        step("Credit ready to adopt", ["Any college can adopt this credit.", B.programs ? "In " + month(B.programs_as_of) + " the course was part of " + comma(B.programs) + " programs at " + comma(B.program_colleges) + " colleges." : ""])]),
        el("div", {}, [el("div", { class: "bridge-maps" }, [B.today ? side("Today", false, many(B.today, "college", "colleges"), (B.today === 1 ? "awards" : "award") + " this credit" + (B.colleges > B.today ? ", and " + comma(B.colleges - B.today) + " more can adopt it" : "")) : null, side("The goal", true, "All " + comma(B.colleges) + " colleges", "that teach the course award it")]), el("p", { class: "bridge-end", text: W.end })])])];
  }
  /* The life of an M-ID, one line through three parts. The local courses gather into one ID, colleges use and refine it, and a dashed stretch leads to a C-IDx, which does not exist yet.
     One dot for each course, then one for each college, filled where it has approved credit for prior learning. The example and every figure are the bridge's. */
  function life(o, B) {
    var NS = "http://www.w3.org/2000/svg", W = STORY.lifecycle, N = B.review && B.review.no_c_id, cpl = N && N.id === B.id ? N.cpl : null, id = B.id_kind + " " + B.id;
    function shape(tag, attrs, text) { var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (text) n.textContent = text; return n; }
    function art(says, kids) { var s = shape("svg", { viewBox: "0 0 400 190", role: "img", "class": "life-art", "aria-label": says }); kids.forEach(function (k) { s.appendChild(k); }); return s; }
    function run(x1, x2, later) { return shape("line", { x1: x1, y1: 95, x2: x2, y2: 95, "class": later ? "life-later" : "life-line" }); }
    function core(x) { return [shape("circle", { cx: x, cy: 95, r: 50, "class": "life-core" }), shape("text", { x: x, y: 91 }, B.id_kind), shape("text", { x: x, y: 109, "class": "life-id" }, B.id)]; }
    function gather() {
      var out = [];
      for (var i = 0; i < B.courses; i++) { var y = B.courses > 1 ? 8 + 174 * i / (B.courses - 1) : 95, x = 14 + 44 * Math.pow((y - 95) / 87, 2); out.push(shape("path", { d: "M" + x.toFixed(1) + " " + y.toFixed(1) + "C150 " + y.toFixed(1) + " 170 95 250 95", "class": "life-line" }), shape("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 3.4, "class": "life-dot" })); }
      return art(comma(B.courses) + " local courses joined to one shared ID, " + id, out.concat([run(350, 400)], core(300)));
    }
    function used() {
      var out = [run(0, 122), run(278, 400)];
      for (var i = 0; i < B.colleges; i++) { var a = 2 * Math.PI * i / B.colleges; out.push(shape("circle", { cx: (200 + 65 * Math.sin(a)).toFixed(1), cy: (95 - 65 * Math.cos(a)).toFixed(1), r: 4.2, "class": i < cpl ? "life-dot" : "life-open" })); }
      out.push(shape("path", { d: "M256.200 151.200A79.500 79.500 0 0 1 143.800 151.200M143.300 163L143.800 151.200L155.600 151.700", "class": "life-back" }));
      return art(cpl ? id + " in use at " + comma(B.colleges) + " colleges, " + comma(cpl) + " with approved credit for prior learning" : id + " in use at " + comma(B.colleges) + " colleges", out.concat(core(200)));
    }
    function ahead() {
      return art("A model curriculum leads to a new C-IDx, both still to come", [run(0, 84, true), shape("path", { d: "M92 40h58l22 22v88h-80z M150 40v22h22 M106 82h52 M106 98h52 M106 114h52 M106 130h34", "class": "life-sheet" }), run(180, 246, true), shape("path", { d: "M238 88l9 7l-9 7", "class": "life-sheet" }),
        shape("circle", { cx: 300, cy: 95, r: 50, "class": "life-later" }), shape("text", { x: 300, y: 101, "class": "life-new" }, "C-IDx")]);
    }
    function part(w, draw, figure, more) {
      return el("li", { class: w[1] === "Today" ? null : "life-goal" }, [draw, el("h4", {}, [document.createTextNode(w[0]), el("span", { class: "deck-tag" + (w[1] === "Today" ? "" : " deck-plan"), text: w[1] })]), figure ? el("p", { class: "deck-n", text: figure }) : null,
        el("ul", {}, (more ? [more] : []).concat(w[2].map(function (t) { return el("li", { text: t }); })))]);
    }
    return [lead(W.lead), el("ol", { class: "life" }, [part(W.shape, gather(), comma(B.courses) + " courses at " + comma(B.colleges) + " colleges, under " + comma(B.titles) + " titles",
        el("li", {}, [document.createTextNode(B.course + (B.no_cid ? " has no C-ID or common course number, so " : " is joined by ")), o.paper ? document.createTextNode(id) : el("a", { href: "#commons/lists/courses/" + encodeURIComponent(B.id), text: id }), document.createTextNode(B.no_cid ? " joins the courses." : ".")])),
      part(W.use, used(), cpl ? "Approved CPL at " + comma(cpl) + " of " + comma(B.colleges) + " colleges" : ""), part(W.next, ahead(), "Reference for a new C-IDx application")]), el("p", { class: "rev-end", text: W.end })];
  }
  /* A student's six moments in a review of credit from another college, and beneath each what College Collections already holds for it (planned; Sam,
     2026-12-27). The example's figures come from the same file as the bridge's; one that could not be counted leaves its words out. */
  function review(o, R) {
    var NS = "http://www.w3.org/2000/svg", W = STORY.review, id = R.id_kind + " " + R.id, N = R.no_c_id;
    function link(text, href) { return o.paper ? document.createTextNode(text) : el("a", { href: href, text: text }); }   /* the live list opens an M-ID course; it holds no C-ID course to open */
    function tag(text, cls) { return el("span", { class: "deck-tag" + (cls ? " " + cls : ""), text: text }); }
    function shape(tag, attrs, text) { var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (text) n.textContent = text; return n; }
    /* one ray for each college that teaches the course, all meeting at its one ID */
    function ring() {
      var s = shape("svg", { viewBox: "0 0 100 100", role: "img", "class": "rev-ring", "aria-label": comma(R.colleges) + " colleges joined to one shared ID, " + id }), at = function (i, r) { var a = 2 * Math.PI * i / R.colleges; return [(50 + r * Math.sin(a)).toFixed(2), (50 - r * Math.cos(a)).toFixed(2)]; };
      for (var i = 0; i < R.colleges; i++) { var a = at(i, 25.5), b = at(i, 46); s.appendChild(shape("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1] })); s.appendChild(shape("circle", { "class": "rev-spot", cx: at(i, 47.6)[0], cy: at(i, 47.6)[1], r: 1 })); }
      s.appendChild(shape("circle", { "class": "rev-core", cx: 50, cy: 50, r: 23.5 })); s.appendChild(shape("text", { x: 50, y: 46.5 }, R.id_kind)); s.appendChild(shape("text", { x: 50, y: 58, "class": "rev-id" }, R.id));
      return s;
    }
    function why(name, says, next) { return el("li", { class: next ? "rev-next" : null }, [el("b", { text: name }), next ? tag(next) : says ? el("span", { text: says }) : null]); }
    function moment(i, name, kids) { return el("li", { class: kids ? "rev-cc" : "rev-own", style: "--n:" + i }, [kids && i === 3 ? el("p", { class: "rev-from", text: W.from }) : null, el("b", { class: "rev-name", text: name })].concat(kids || [el("p", { text: W.own })])); }
    function of(n, all, word) { return n ? comma(n) + " of " + comma(all) + " " + word : ""; }
    function way(words, more) { return el("div", { class: "rev-way" }, [el("b", { text: words[0] }), el("p", { text: words[1] })].concat(more || [])); }
    return [lead(W.lead), el("p", { class: "deck-more" }, [tag("Planned", "deck-plan"), document.createTextNode(W.planned)]),
      el("ol", { class: "rev" }, [moment(1, "Student asks"), moment(2, "Transcript read"),
        moment(3, "Matches found", [el("div", { class: "rev-one" }, [ring(), el("div", {}, [el("p", { class: "deck-n", text: comma(R.courses) + " courses at " + comma(R.colleges) + " colleges" }),
          el("p", {}, [document.createTextNode(R.course + " has one shared ID, "), el("b", { text: id }), document.createTextNode("." + (R.approved ? " Of these, " + comma(R.approved) + " were approved by " + month(R.approved_as_of) + "." : ""))])])])]),
        moment(4, "Credit decided", [way(W.done), way(W.open, N ? [el("p", {}, [document.createTextNode(N.course + ", "), link(N.id_kind + " " + N.id, "#commons/lists/courses/" + encodeURIComponent(N.id)), document.createTextNode(": " + comma(N.courses) + " credit courses at " + comma(N.colleges) + " colleges.")]),
          el("ul", { class: "rev-why" }, [N.cpl ? why("Approved CPL", of(N.cpl, N.colleges, "colleges")) : null, why("Description", of(N.descriptions, N.courses, "courses")), why("Learning outcomes", of(N.outcomes, N.courses, "courses")), why("ASSIST agreements", "", "To connect")].filter(Boolean))] : null)]),
        moment(5, "Student told", [el("p", { text: W.left })]), moment(6, "Appeal")]),
      el("p", { class: "rev-end", text: W.end })];
  }
  /* The three ways a student's learning reaches a college, standing on the one list they share. */
  function doors(o) {
    var W = STORY.doors;
    function said(x) { return typeof x === "string" || o.paper ? document.createTextNode(typeof x === "string" ? x : x[0]) : el("a", { href: x[1], target: /^https/.test(x[1]) ? "_blank" : null, rel: /^https/.test(x[1]) ? "noopener" : null, text: x[0] }); }
    return [lead(W.lead), el("div", { class: "doors" }, W.of.map(function (d) {
      return el("section", { class: d[2] ? "doors-plan" : null }, [el("h4", { text: d[0] }), d[2] ? el("span", { class: "deck-tag deck-plan", text: d[2] }) : null, el("p", {}, d[1].map(said))]);
    })), el("div", { class: "doors-floor" }, [el("h4", { text: W.floor }), el("p", { text: W.under })])];
  }
  function slides(o) {
    var H = o.how, V = o.vision, out = [];
    /* a word that leaves the slides for the drawing it names; paper has none */
    function draw(view, text) {
      if (!o.draw) return null;
      var b = el("button", { type: "button", class: "deck-word", "data-draw": view, text: text }); b.addEventListener("click", function () { o.draw(view); });
      return el("p", { class: "deck-more" }, [b]);
    }
    /* key: the word a slide's address carries, so a link stays with its slide when one is added or left out */
    function add(key, title, kids, has) { if (has !== false) out.push({ key: key, title: title, kids: kids }); }
    function steps(title, x, wide, under) { add(x.id, title, [set(x.steps, wide), under], x.steps.length > 0); }
    function stages(key, title, ids) {
      add(key, title, [set(ids.map(function (id) { var s = byId(H.STAGES, id); return [s.name, s.line, el("div", {}, [el("p", { text: s.steps.map(function (y) { return y[0]; }).join(" \u00b7 ") }), el("p", { class: "deck-tools", text: (s.tools || []).join(", ") })])]; }), ids.length)]);
    }
/* the story */
    add("cover", "College Collections", [lead(o.subtitle), more(V.aim), el("p", { class: "deck-foot", text: "CPL Initiative, California Community Colleges Chancellor\u2019s Office. " + dated(o.now || Date.now()) })]);
    add("vision", "College Collections Vision 2030", [lead(V.lead), lead(V.access)]);
    add("reach", "College and career within reach of millions", [el("p", { class: "deck-lead" }, [V.study ? el("a", { href: V.study, target: "_blank", rel: "noopener", text: V.people[0], style: "color:inherit" }) : document.createTextNode(V.people[0]), document.createTextNode(V.people[1])]), more(V.employers)]);
    add("people", "The people building it", [more(V.before), set(V.work.map(function (w) { return [upper(w[0]), upper(w[1]) + "."]; }), 4)]);
    var P = ((o.deck || {}).pairs || []).filter(function (p) { return typeof p.n === "number"; }), R = results(o);
    add("programs", "Programs, courses and learning outcomes", [pairs(P), P.length ? el("p", { class: "deck-foot", text: "Counted " + dated(o.deck.counted_at) }) : null], P.length > 0);
    if (o.bridge && o.bridge.map) add("bridge", STORY.bridge.title, function () { return bridge(o, o.bridge); });
    if (o.bridge && o.bridge.id_kind === "M-ID") add("lifecycle", STORY.lifecycle.title, function () { return life(o, o.bridge); });
    if (o.bridge && o.bridge.review) add("review", STORY.review.title, function () { return review(o, o.bridge.review); });
    add("doors", STORY.doors.title, doors(o));
    add("credentials", "Credentials, credit and partners", function () { return [set(cardsOf(o, false), 4), more(STORY.credentials)]; }, cardsOf(o, false).length > 0);
    if (PARTNERS.length) { add("systems", "Systems and partners across California", [roles(PARTNERS.slice(0, 2), "1fr 2fr")]); add("partners", "Partners in transfer and careers", [roles(PARTNERS.slice(2), "1fr 1fr")]); }
    if (o.example && (o.example.columns || []).length) add("pathway", o.example.title, function () { return pathway(o, o.example); });
    add("steps", "Seven steps to a shared answer", [el("ol", { class: "deck-line" }, H.STAGES.map(function (s) { return el("li", {}, [el("b", { text: s.name }), el("span", { class: "deck-who", text: s.who }), el("span", { text: s.line })]); })), draw("flow", "Interactive procedures")]);
    add("figures", "Results for students and colleges", [more(STORY.results), el("div", { class: "deck-set deck-3 deck-results" }, R.map(function (g) { return el("div", {}, [el("h4", { text: g[0] })].concat([].concat.apply([], g[1].map(function (r) { return [el("p", { class: "deck-n", text: figure(r) }), el("p", { text: r.says })]; })))); })), o.deck && o.deck.counted_at ? el("p", { class: "deck-foot", text: "Counted " + dated(o.deck.counted_at) }) : null], R.length > 0);
    add("close", STORY.close.title, [lead(STORY.close.lead), set(STORY.close.steps, 4), el("p", { class: "deck-foot", text: STORY.close.thanks })]);
    /* the appendix, for the teams that build and review */
    add("appendix", "Technical appendix", [lead(STORY.appendix)]);
    stages("collection", "Collection procedures", ["sources", "connect", "collect", "store"]);
    stages("curation", "Curation and publishing procedures", ["align", "curate", "publish"]);
    H.SUPPORTS.forEach(function (x) { var own = x.steps.filter(function (s) { return TOLD_BY_SCHEDULE.indexOf(s[0]) < 0; }); steps(x.name, { id: x.id, steps: own }, own.length); });
    steps("Data governance", byId(H.BANDS, "governance"), 3, el("p", { class: "deck-more deck-under" }, [el("span", { class: "deck-tag deck-plan", text: "Planned" }), document.createTextNode(H.PARTNER_ROLES)]));
    steps("Change procedures", byId(H.BANDS, "change"), 3);
    steps("Security and privacy checks", byId(H.BANDS, "checks"), 3);
    add("schema", "Database schema", [el("p", { class: "deck-more how-lead", text: H.STORED + (o.paper ? "" : " Select a key for the tables it joins.") + " " + H.PLANNED_TABLES }), H.schema(o.paper), el("p", { class: "how-foot", text: H.STUDENT_RECORDS + " " + H.CHATBOX })]);
    steps("Supporting services", byId(H.BANDS, "services"), 3);
    steps("Gaps to fill next", byId(H.BANDS, "gaps"), 3);
    var F = o.numbers && o.numbers.counted_at ? (o.numbers.rows || []).filter(function (r) { return typeof r.n === "number" && r.says && ["colleges", "outcomes", "links"].indexOf(r.id) < 0; }) : [];
    add("process", "Process figures", [set(F.map(function (r) { return [r.n.toLocaleString("en-US"), r.says]; }), 3, "deck-figs"), F.length ? el("p", { class: "deck-foot", text: "Counted at last publication, " + dated(o.numbers.counted_at) }) : null], F.length > 0);
    return out;
  }
  var live = null;   /* the deck that is open, if one is */
  function open(o) {
    learn(o);
    css(); if (live) live.away(true);
    var S = slides(Object.assign({}, o, { draw: o.draw && function (view) { done(true); o.draw(view); } })), at = 0, d = el("dialog", { class: "deck", id: "commons-deck", "aria-labelledby": "commons-deck-h" });
    var count = el("p", { id: "commons-deck-n", role: "status" }), title = el("h3", { id: "commons-deck-h", tabindex: "-1" }), part = el("div"), gone = el("i");
    function word(text, fn, id) { var b = el("button", { type: "button", class: "deck-word", id: id, text: text }); b.addEventListener("click", fn); return b; }
    var prev = word("Previous", function () { go(at - 1); }, "commons-deck-prev"), next = word("Next", function () { go(at + 1); }, "commons-deck-next");
    /* The presenter's words: every slide by name, what to say beside this one, and the whole screen. */
    var list = el("nav", { class: "deck-list", id: "commons-deck-list", "aria-label": "All slides", hidden: "" }), note = el("aside", { class: "deck-note", id: "commons-deck-note", "aria-label": "Speaker notes", hidden: "" }), inner = null;
    function toggled(b, box, open) { if (open) box.removeAttribute("hidden"); else box.setAttribute("hidden", ""); b.setAttribute("aria-expanded", String(open)); }
    var all = word("All slides", function () { toggled(all, list, list.hasAttribute("hidden")); if (!list.hasAttribute("hidden")) { var b = list.querySelector("[aria-current]"); if (b) b.focus(); } }, "commons-deck-all");
    var says = word("Notes", function () { toggled(says, note, note.hasAttribute("hidden")); }, "commons-deck-notes");
    var full = document.fullscreenEnabled ? word("Full screen", function () { if (document.fullscreenElement) document.exitFullscreen(); else inner.requestFullscreen().catch(function () {}); }, "commons-deck-full") : null;
    all.setAttribute("aria-expanded", "false"); all.setAttribute("aria-controls", "commons-deck-list"); says.setAttribute("aria-expanded", "false"); says.setAttribute("aria-controls", "commons-deck-note");
    function whole() { if (full) full.textContent = document.fullscreenElement ? "Leave full screen" : "Full screen"; }
    var split = S.map(function (x) { return x.key; }).indexOf("appendix");
    [["Main story", S.slice(0, split < 0 ? S.length : split)], ["Technical appendix", split < 0 ? [] : S.slice(split)]].forEach(function (g) {
      if (g[1].length) list.appendChild(el("div", {}, [el("h4", { text: g[0] }), el("ol", { start: String(S.indexOf(g[1][0]) + 1) }, g[1].map(function (x) {
        var b = word(x.title, function () { toggled(all, list, false); go(S.indexOf(x)); title.focus(); }); b.setAttribute("data-to", x.key); return el("li", {}, [b]); }))]));
    });
    var body = el("div", { class: "deck-body", role: "region", tabindex: "0", "aria-labelledby": "commons-deck-h" }, [el("section", { class: "deck-slide" }, [title, part])]);
    /* A slide by its word. A number still finds its place in the deck, as the first links had it; a word no slide has opens the first. */
    function find(w) { for (var i = 0; i < S.length; i++) if (S[i].key === w) return i; return /^\d+$/.test(w) ? Number(w) - 1 : 0; }
    function told() { if (o.moved) o.moved(S[at].key); }
    function show(n) {
      at = Math.max(0, Math.min(S.length - 1, n));
      d.setAttribute("data-slide", S[at].key); title.textContent = S[at].title; part.textContent = ""; kidsOf(S[at]).forEach(function (k) { if (k) part.appendChild(k); });
      count.textContent = "Slide " + (at + 1) + " of " + S.length; gone.style.width = Math.round(100 * (at + 1) / S.length) + "%";
      prev.disabled = at === 0; next.disabled = at === S.length - 1; body.scrollTop = 0;
      list.querySelectorAll("button").forEach(function (b) { if (b.getAttribute("data-to") === S[at].key) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      note.textContent = NOTES[S[at].key] || "No notes for this slide.";
      lines();
    }
    function lines() { var v = part.querySelector(".how-schema"); if (v) v.redraw(); }   /* the schema's lines are measured on the slide, so they are drawn once it shows and again at a new size */
    function go(n) { var was = at; show(n); if (at === was) return; title.focus(); told(); }
    function done(left) {
      if (!d.parentNode) return;
      window.removeEventListener("hashchange", other); window.removeEventListener("resize", lines); document.removeEventListener("fullscreenchange", whole); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); d.parentNode.removeChild(d); live = null; if (o.closed) o.closed(left === true);
    }
    function other() { if (!/^#commons(\/|$)/.test(location.hash)) done(true); }   /* another tab puts it away */
    function shut() { if (typeof d.close === "function" && d.open) d.close(); else done(); }
    d.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape" && !list.hasAttribute("hidden")) { e.preventDefault(); toggled(all, list, false); all.focus(); return; }
      /* a course being read, or the list of slides, keeps the arrow keys to itself */
      if (/^Arrow/.test(e.key) && e.target.closest && e.target.closest(".way,.deck-list")) return;
      var to = { ArrowRight: at + 1, PageDown: at + 1, ArrowLeft: at - 1, PageUp: at - 1, Home: 0, End: S.length - 1 }[e.key];
      if (to != null) { e.preventDefault(); go(to); }
    });
    d.appendChild(el("div", { class: "deck-in" }, [el("div", { class: "deck-grid", "aria-hidden": "true" }),
      el("div", { class: "deck-bar" }, [count, el("div", { class: "deck-acts" }, [prev, next, all, says, full, word("Print or save as PDF", function () { print(o); }, "commons-deck-print-go"), word("Close", shut, "commons-deck-close")])]),
      list, body, note, el("div", { class: "deck-gone", "aria-hidden": "true" }, [gone])]));
    inner = d.firstChild; if (o.light) inner.style.backgroundImage = o.light; document.addEventListener("fullscreenchange", whole); window.addEventListener("resize", lines);
    d.addEventListener("close", done);
    (o.host || document.body).appendChild(d);
    show(find(o.at)); told();
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    lines(); title.focus(); window.addEventListener("hashchange", other);
    live = { go: function (w) { show(find(w)); title.focus(); told(); }, away: done };
    return d;
  }
  /* One slide a page, drawn afresh beside the page and taken away once the print window closes. */
  function print(o) {
    var root = document.documentElement, old = document.getElementById("commons-deck-print"), p = el("div", { id: "commons-deck-print", "aria-hidden": "true" });
    if (old) old.parentNode.removeChild(old);
    /* the light and the yellow are the Commons' own colors, named on its tab: the pages stand beside the tab, so they take them along */
    var own = getComputedStyle(o.host || document.body);
    ((o.light || "") + document.getElementById("commons-deck-css").textContent).replace(/--cmn-[a-z-]+/g, function (name) { p.style.setProperty(name, own.getPropertyValue(name)); });
    slides(Object.assign({}, o, { draw: null, paper: true })).forEach(function (s) {
      var page = el("div", { class: "deck deck-page" }, [el("div", { class: "deck-slide" }, [el("h3", { text: s.title })].concat(kidsOf(s)))]);
      if (o.light) page.style.backgroundImage = o.light;
      p.appendChild(page);
    });
    document.body.appendChild(p); root.classList.add("deck-prints");
    var named = document.title; document.title = "College Collections slide deck";   /* the name a saved PDF takes */
    function after() { window.removeEventListener("afterprint", after); root.classList.remove("deck-prints"); document.title = named; if (p.parentNode) p.parentNode.removeChild(p); }
    window.addEventListener("afterprint", after); window.print();
  }
  window.CPL_COMMONS_DECK = { open: open, slides: slides, print: print, go: function (w) { if (live) live.go(w); }, away: function () { if (live) live.away(true); } };
})();
