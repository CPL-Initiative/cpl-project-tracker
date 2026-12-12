// The funding page's story hero (funding-model/story_hero.js) frames each photo exactly as the Team Library's hero does
// (library.js HERO_FRAME): its FRAME is a copy, and this test fails when the two differ (S797, 2026-12-12).
"use strict";
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
function check(name, ok) { if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
function frameOf(file, name) {
  const src = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const i = src.indexOf("var " + name + " = {");
  if (i < 0) return null;
  const body = src.slice(src.indexOf("{", i), src.indexOf("};", i) + 1);
  return new Function("return " + body)();
}
const lib = frameOf("library.js", "HERO_FRAME"), fund = frameOf("funding-model/story_hero.js", "FRAME");
check("both frames read", !!lib && !!fund);
check("the funding hero frames every photo as the Team Library does", JSON.stringify(lib) === JSON.stringify(fund));
const hero = fs.readFileSync(path.join(__dirname, "..", "funding-model/story_hero.js"), "utf8");
check("the page loads the hero after the simple view",
  /<script src="simple_view.js"><\/script>\s*<script src="story_hero.js"><\/script>/.test(fs.readFileSync(path.join(__dirname, "..", "funding-model/index.html"), "utf8")));
check("the hero reads the stories from the story view itself", hero.indexOf('"../library/my-cpl-story/"') !== -1 && hero.indexOf("var S=") !== -1);
check("reduced motion shows one photo and no Pause", /prefers-reduced-motion:reduce\)\{\.fh-slide\{transition:none\}\.fh-pause\{display:none\}/.test(hero));
console.log("\n" + pass + "/" + (pass + fail) + " assertions passed");
process.exit(fail ? 1 : 0);
