// The public header standard (Sam, 2026-12-27): the College Collections header's blue, light and seal on every public view, the funding page first
// ("the same blue header with the downlight and seal ... I don't want anything else changed on the page"). What this guards:
//   (1) library/public_band.css is what scripts/build_public_band.js writes from the College Collections code, so the two never drift;
//   (2) the seal the file points to exists, and nothing in it paints on paper, where white words would vanish;
//   (3) each public page on the standard links the file and puts cpl-band on its header.
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0, bad = 0; const check = (name, ok, why) => { n++; if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  -> " + JSON.stringify(why))); };
const B = require("../scripts/build_public_band.js"), css = read("library/public_band.css");
check("(1) the shared band is the College Collections header's own ground", css === B.css(), "run node scripts/build_public_band.js");
const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]);
check("(2) the seal it draws is a file the site serves", urls.length === 3 && urls.every((u) => fs.existsSync(path.join(ROOT, "library", u)) && read(".github/pages_allowlist.txt").includes("commons_seal.svg")), urls);
check("(2) nothing paints on paper", css.replace(/\/\*[^]*?\*\//g, "").split(/(?=@media)/).filter((x) => x.trim()).every((x) => /^@media screen/.test(x.trim())));
check("(2) the words' color is set with the ground, never apart from it", /\.cpl-band\.cpl-band\{color:var\(--on-band\);background-color:var\(--band\);background-image:url/.test(css));
const PAGES = [{ page: "funding-model/index.html", link: "../library/public_band.css", header: "funding-model/story_hero.js" }];
PAGES.forEach((p) => {
  check("(3) " + p.page + " links the shared band", read(p.page).includes('<link rel="stylesheet" href="' + p.link + '">'));
  const h = read(p.header), adds = (h.match(/classList\.add\("fh-hero"[^)]*\)/g) || []);
  check("(3) " + p.page + " puts it on its header, wherever the header is drawn", adds.length > 0 && adds.every((a) => a.includes('"cpl-band"')), adds);
});
console.log(n - bad + "/" + n + " checks passed"); process.exit(bad ? 1 : 0);
