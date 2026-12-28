// The public header standard (Sam, 2026-12-27): the College Collections header's blue, light and seal on every public view, the funding page first
// ("the same blue header with the downlight and seal ... I don't want anything else changed on the page"). What this guards:
//   (1) library/public_band.css is what scripts/build_public_band.js writes from the College Collections code, so the two never drift;
//   (2) the seal the file points to exists, and nothing in it paints on paper, where white words would vanish;
//   (3) a clickable word on the band is white and heavier with no underline at rest, and the keyboard can see where it is;
//       and where words cross the light on the band's floor, the shade over it follows the light's own shape;
//   (4) each public page on the standard links the file and puts cpl-band on its header.
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0, bad = 0; const check = (name, ok, why) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  -> " + JSON.stringify(why))); };
const B = require("../scripts/build_public_band.js"), css = read("library/public_band.css");
check("(1) the shared band is the College Collections header's own ground", css === B.css(), "run node scripts/build_public_band.js");
// The numbers come from the College Collections code and the colors from the dashboard's tokens; a value that goes missing stops the build by name.
const K = require("../commons_canonical_lists.js"), CODE = read("commons_canonical_lists.js"), TOKENS = read("CPL_Dashboard.html"), says = (from) => { try { B.css(from); return "built"; } catch (e) { return e.message; } };
const without = (o, k) => { const c = Object.assign({}, o); delete c[k]; return c; };
["RAYS", "LIGHT", "lightOver", "SEAL", "sealed"].forEach((k) => check("(1) with no " + k + " the build stops and says so", says({ band: without(K, k) }).includes(" needs " + k + ","), says({ band: without(K, k) })));
check("(1) a missing part of the light or the seal is named too", says({ band: Object.assign({}, K, { LIGHT: without(K.LIGHT, "band") }) }).includes("LIGHT.band") && ["file", "wide", "phone"].every((k) => says({ band: Object.assign({}, K, { SEAL: without(K.SEAL, k) }) }).includes("SEAL." + k)));
["--seal-blue", "--on-seal-blue", "--lib-sig-mark"].forEach((t) => check("(1) with no " + t + " token the build stops and says so", says({ page: TOKENS.split(t + ":").join("--gone:") }).includes(" needs " + t + ","), says({ page: TOKENS.split(t + ":").join("--gone:") })));
["--cmn-beam", "--cmn-beam-deep"].forEach((t) => check("(1) with no " + t + " the build stops and says so", says({ code: CODE.split(t + ":").join("--gone:") }).includes(" needs " + t + ",")));
check("(1) the builder holds no color of its own", !/#[0-9a-f]{3,8}\b/i.test(read("scripts/build_public_band.js")));
const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
check("(2) the seal it draws is a file the site serves", urls.length === 3 && urls.every((u) => fs.existsSync(path.join(ROOT, "library", u)) && read(".github/pages_allowlist.txt").includes("commons_seal.svg")), urls);
check("(2) nothing paints on paper", css.replace(/\/\*[^]*?\*\//g, "").split(/(?=@media)/).filter((x) => x.trim()).every((x) => /^@media screen/.test(x.trim())));
check("(2) the words' color is set with the ground, never apart from it", /\.cpl-band\.cpl-band\{color:var\(--on-band\);background-color:var\(--band\);background-image:url/.test(css));
// A clickable word on the band (Sam, 2026-12-27: "take off the underlines on the links"): white, told by weight 600, the underline back on hover and focus.
const rule = (sel) => { const m = css.split("\n").find((l) => l.startsWith(sel + "{")); return m ? m.slice(sel.length) : ""; }, ON = ":root .cpl-band.cpl-band ", LINK = ON + ":is(a:not([class]),.sh-name)";
check("(3) a link on the band is white and weight 600", rule(ON + "a:not([class])") === "{color:var(--on-band);font-weight:600}", rule(ON + "a:not([class])"));
check("(3) a link and the student's name carry no underline at rest", rule(LINK) === "{text-decoration-line:none}", rule(LINK));
check("(3) the underline comes back under the pointer and the keyboard", rule(LINK + ":is(:hover,:focus-visible)") === "{text-decoration-line:underline}");
check("(3) the keyboard's ring is white on the blue", rule(ON + ":is(a,button,summary,input,select):focus-visible") === "{outline-color:var(--on-band)}");
// Words that cross the light on the band's floor (class cpl-band-words): the shade is centered where the light is, a little wider, and only where the light is at full strength.
const light = /radial-gradient\(ellipse ([\d.]+)% ([\d.]+)px at ([^,]+),/.exec(css), over = (css.match(/@media screen and \(min-width:1181px\)\{([^]*?)\}\}/) || [])[1] || "";
const dim = /::before\{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient\(ellipse ([\d.]+)% ([\d.]+)px at ([^,]+),color-mix\(in srgb,var\(--band\) 38%,transparent\) 55%,transparent\)/.exec(over);
check("(3) the shade under words that cross the light lies over that light", !!dim && dim[3] === light[3] && +dim[1] > +light[1] && +dim[2] > +light[2] && /isolation:isolate/.test(over), over);
check("(3) and a header that sets its own position keeps it", over.startsWith(":where(.cpl-band-words){position:relative}"), over.slice(0, 80));
check("(1) with no light on the floor the build stops and says so", says({ band: Object.assign({}, K, { sealed: () => "background-image:url(x)" }) }).includes("LIGHT.band.land"));
// Every public page on the standard: the stylesheet it links, and the header that carries the class, in its markup (tag) or in the script that draws it (header).
// A Library piece takes it from library/piece_header.js, which adds the link and the class together; the veteran map loads nothing, so the file is written into it, seal and all.
const SEAL64 = "url(data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, "commons_seal.svg")).toString("base64") + ")";
const INSIDE = css.replace(/url\(\.\.\/commons_seal\.svg\)/g, "var(--band-seal)").replace(".cpl-band{--band:", ":root{--band-seal:" + SEAL64 + ";--band:");
const PAGES = [
  { page: "funding-model/index.html", link: "../library/public_band.css", header: "funding-model/story_hero.js", adds: /classList\.add\("fh-hero"[^)]*\)/g },
  { page: "library/index.html", link: "./public_band.css", tag: /<section class="hero[^>]*>/g },
  { page: "library/adopt/index.html", link: "../public_band.css", tag: /<section class="hero[^>]*>/g },
  { page: "library/my-cpl-story/index.html", link: "../public_band.css", tag: /<main class="hero[^>]*>|<div class="cta[ "][^>]*>/g },
  { page: "library/cpl-innovation-showcase/index.html", link: "../public_band.css", tag: /<section class="top[^>]*>/g },
  { page: "library/cpl-opportunity/index.html", link: "../public_band.css", also: "college_cpl_workbook.js", tag: /<div class="cpo-hero\b(?!-)[^>]*>/g },
  { page: "library/piece_header.js", has: "new URL('./public_band.css', HERE)", tag: /head\.classList\.add\([^)]*\)/g },
  { page: "fact-sheet/index.html", link: "../library/public_band.css", tag: /<div class="masthead[^>]*>/g },
  { page: "kb-portal/index.html", link: "../library/public_band.css", tag: /<header class="brand[^>]*>/g },
  { page: "sierra/index.html", link: "../library/public_band.css", tag: /<div class="s-top[^>]*>/g },   // on her arriving view only: tests/sierra_blue_header.test.js
  { page: "veteran-sprint-map/ca_cpl_map_selfcontained.html", has: INSIDE, tag: /<header(?! class="cplh")[^>]*>/g },
  { page: "prototype/skyview.html", link: "../library/public_band.css", tag: /<header class="mast[^>]*>|<div class="u-top[^>]*>/g },
];
PAGES.forEach((p) => {
  check("(4) " + p.page + (p.link ? " links the shared band" : " brings the shared band in"), read(p.page).includes(p.has || '<link rel="stylesheet" href="' + p.link + '">'));
  const adds = (read(p.header || p.page) + (p.also ? read(p.also) : "")).match(p.adds || p.tag) || [];
  check("(4) " + p.page + " puts it on its header, wherever the header is drawn", adds.length > 0 && adds.every((a) => /\bcpl-band\b/.test(a)), adds);
});
// Every piece in the Library has a header piece_header.js knows, and loads the script that brings it (sierra/sidebar.js). One is a sketch of CPL Pathways with no header of its own.
const HEAD = /<(?:div|section|header)[^>]* class="hero[ "]|<header class="top"/, SKETCH = ["cpl-pathways-partners-ppm-cvc-assist"];
const pieces = fs.readdirSync(path.join(ROOT, "library")).filter((d) => fs.existsSync(path.join(ROOT, "library", d, "index.html")) && !PAGES.some((p) => p.page === "library/" + d + "/index.html"));
const outside = pieces.filter((d) => { const t = read("library/" + d + "/index.html"); return !/sierra\/sidebar\.js/.test(t) || !HEAD.test(t); });
check("(4) every Library piece takes it through piece_header.js", pieces.length > 10 && JSON.stringify(outside) === JSON.stringify(SKETCH), outside);
// Inside COBI the portal and the veteran map keep the header they had.
const PORTAL = read("kb-portal/styles.css"), WORD = (PORTAL.match(/\n\.btn \{([^}]*)\}/) || [])[1] || "", BACK = (PORTAL.match(/\n\.btn:hover, \.btn:focus-visible \{([^}]*)\}/) || [])[1] || "";
check("(3) the KB portal's words carry no underline at rest; it returns under the pointer and at keyboard focus", /text-decoration: none/.test(WORD) && /font-weight: 600/.test(WORD) && /text-decoration: underline/.test(BACK), [WORD, BACK]);
check("(4) framed in COBI, the portal's header drops it", /if \(window\.self !== window\.top\) document\.querySelector\("header\.brand"\)\.classList\.remove\("cpl-band"\)/.test(read("kb-portal/index.html")));
check("(4) framed in COBI, the veteran map's header drops it", read("veteran-sprint-map/ca_cpl_map_selfcontained.html").includes('if(document.documentElement.classList.contains("embed"))document.querySelector("main>header").className="";'));
// SkyView's chips and menus keep their own ground, so the row hands them the ink the band would have turned white.
const SKY = read("prototype/ccr_atlas_v1.html");
check("(4) on SkyView only the title, the menu's dots and the window's icons turn white", /:root \.cpl-band\.cpl-band:is\(\.u-top,\.mast\)\{color:var\(--text-body\)\}/.test(SKY) &&
  /\.cpl-band:is\(\.u-top,\.mast\) :is\(\.u-title,\.brand,\.tag\),\.u-top\.cpl-band :is\(\.u-more,\.u-wins\)>\.u-ico:not\(:hover\)\{color:var\(--on-band\)\}/.test(SKY));
check("(4) and a menu that drops from its row keeps the page's own keyboard ring", /:is\(\.u-more-panel,\.u-show-menu,\.u-views-menu,\.sug,\.askbox\) :is\(a,button,summary,input,select\):focus-visible\{outline-color:var\(--focus-ring\)\}/.test(SKY));
console.log(n - bad + "/" + n + " checks passed"); process.exit(bad ? 1 : 0);
