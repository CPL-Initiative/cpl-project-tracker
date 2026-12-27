// The public header standard (Sam, 2026-12-27): the College Collections header's blue, light and seal on every public view, the funding page first
// ("the same blue header with the downlight and seal ... I don't want anything else changed on the page"). What this guards:
//   (1) library/public_band.css is what scripts/build_public_band.js writes from the College Collections code, so the two never drift;
//   (2) the seal the file points to exists, and nothing in it paints on paper, where white words would vanish;
//   (3) a clickable word on the band is white and heavier with no underline at rest, and the keyboard can see where it is;
//   (4) each public page on the standard links the file and puts cpl-band on its header.
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0, bad = 0; const check = (name, ok, why) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  -> " + JSON.stringify(why))); };
const B = require("../scripts/build_public_band.js"), css = read("library/public_band.css");
check("(1) the shared band is the College Collections header's own ground", css === B.css(), "run node scripts/build_public_band.js");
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
// Every public page on the standard: the stylesheet it links, and the header that carries the class, in its markup (tag) or in the script that draws it (header).
const PAGES = [
  { page: "funding-model/index.html", link: "../library/public_band.css", header: "funding-model/story_hero.js", adds: /classList\.add\("fh-hero"[^)]*\)/g },
  { page: "library/index.html", link: "./public_band.css", tag: /<section class="hero[^>]*>/g },
];
PAGES.forEach((p) => {
  check("(4) " + p.page + " links the shared band", read(p.page).includes('<link rel="stylesheet" href="' + p.link + '">'));
  const adds = read(p.header || p.page).match(p.adds || p.tag) || [];
  check("(4) " + p.page + " puts it on its header, wherever the header is drawn", adds.length > 0 && adds.every((a) => /\bcpl-band\b/.test(a)), adds);
});
console.log(n - bad + "/" + n + " checks passed"); process.exit(bad ? 1 : 0);
