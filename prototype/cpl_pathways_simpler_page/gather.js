// Gathers the Cerritos ironworker journey from the page's own data, for the picture of the simpler page.
const { JSDOM } = require("jsdom"), fs = require("fs"); const root = process.argv[2], w = new JSDOM("", { runScripts: "outside-only" }).window;
for (const f of ["cpl_pathways_data.js", "cpl_pathways_roep_data.js"]) w.eval(fs.readFileSync(root + "/" + f, "utf8"));
const [L, B] = w.CPL_PATHWAYS.programs, A = w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === L.roep_key);
const o = { ladder: L, bs: B, as: { title: A.title, award: A.award, figure: A.display.figure, counts: A.display.counts, courses: A.display.courses, record: A.record } };
fs.writeFileSync(process.argv[3], JSON.stringify(o)); const c = (x, n) => JSON.stringify(x === undefined ? null : x).slice(0, n);
for (const s of L.steps) console.log(s.id, "| what:", c(s.what, 150), "| points", (s.points || []).length, c((s.points || [])[0], 170), "| cpl", c(s.cpl, 120), s.certificates ? "| certs " + c(s.certificates, 200) : "");
console.log("figure", c(A.display.figure, 300)); const k = Object.keys(A.display.courses); console.log(k.length, k.slice(0, 3), c(A.display.courses[k[0]], 600));
console.log("record", Object.keys(A.record || {}).join(","));
