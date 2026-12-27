/* The College Collections header's own ground, read out of the live code (RAYS, LIGHT, lightOver, SEAL, sealed), so the mock draws the same light and seal. */
const fs = require("fs"), root = process.argv[2], s = fs.readFileSync(root + "/commons_canonical_lists.js", "utf8");
const from = s.indexOf("  var RAYS = "), to = s.indexOf("  function ensureCss() {", from); const f = new Function(s.slice(from, to) + "\nreturn { wide: sealed(1, SEAL.wide), half: sealed(0.5, SEAL.wide), phone: sealed(0.5, SEAL.phone) };")();
const fix = (x) => x.replace(/url\(([^)]+)\)/, "url(stories/$1)"); global.window = {}; global.document = { querySelector() { return null; } };
new Function("window", "document", fs.readFileSync(root + "/library/story_hero.js", "utf8"))(global.window, global.document);
process.stdout.write(JSON.stringify({ wide: fix(f.wide), half: fix(f.half), phone: fix(f.phone), hero: global.window.CPL_STORY_HERO.headerCss() }));
