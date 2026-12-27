// The page's own CPL chip and its rules, taken from the page itself, so the picture shows the real one.
const { JSDOM } = require("jsdom"), fs = require("fs"); const root = process.argv[2] + "/", w = new JSDOM('<body><div id="cpl-pathways-root"></div></body>', { runScripts: "outside-only", url: "https://example.org/#cpl-pathways" }).window;
for (const f of ["cpl_pathways_data.js", "cpl_pathways_roep_data.js"]) w.eval(fs.readFileSync(root + f, "utf8")); w.Element.prototype.scrollIntoView = () => {}; w.eval(fs.readFileSync(root + "cpl_pathways.js", "utf8"));
const T = w.CPL_PATHWAYS_TAB, r = w.document.getElementById("cpl-pathways-root"); T._roepView.lay = "req"; T._roepView.who = "public"; T._renderRoepProgram(r, w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158"));
const chip = r.querySelector(".cplpw-rcpl").outerHTML, css = [...w.document.querySelectorAll("style")].map((s) => s.textContent).join("\n").split("\n").filter((l) => /cplpw-rcpl|cplpw-mapptr/.test(l) && !/@media/.test(l)).join("\n");
fs.writeFileSync(process.argv[3], JSON.stringify({ chip, css })); console.log(chip.length, css.length, chip.slice(0, 160)); process.exit(0);
