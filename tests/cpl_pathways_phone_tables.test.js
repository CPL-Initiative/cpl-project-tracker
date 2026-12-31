// On a phone a table's rows stand as blocks and its headings are out of sight, so each cell names its own column. Without that
// "2 units", "Los Angeles" and "11 colleges" stand under one another with nothing to say what each one is.
const fs = require("fs"), path = require("path");
const { open, txt } = require("./cpl_pathways_views_page.js");
const results = [], read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
function check(name, cond, why) { results.push([name, !!cond, why]); }
const FILES = ["cpl_pathways_credential.js", "cpl_pathways_school.js", "cpl_pathways_partner.js"];
(async () => {
  // A label is always one of the headings: a renamed column takes its cells along.
  for (const f of FILES) {
    const code = read(f).replace(/^\s*\/\/.*$/gm, ""), labels = [...code.matchAll(/\btd\((?:[^;\n]|\n(?!\s*\n))*?,\s*"([A-Z][^"]*)"\)/g)].map((m) => m[1]);
    const lone = [...new Set(labels)].filter((l) => code.split('"' + l + '"').length < 3);
    check("every cell's label in " + f + " is a heading there too", labels.length > 1 && !lone.length, { labels: labels.length, lone });
  }
  const p = await open({ hash: "#cpl-pathways/credential/OSHA%2030" });
  for (let i = 0; i < 6; i++) await p.settle();
  const tables = [...p.root.querySelectorAll("table.cplpcr-t")];
  const off = tables.flatMap((t) => { const heads = [...t.tHead.rows[0].cells].map(txt); return [...t.tBodies[0].rows].flatMap((r) => [...r.cells].map((c, i) => [c.tagName, c.getAttribute("data-l"), heads[i]]).filter((x) => x[0] === "TD" && x[1] !== x[2])); });
  check("\u2b50 on a credential's page each cell names the column it stands in", tables.length > 0 && !off.length, { tables: tables.length, off: off.slice(0, 4) });
  const css = [...p.w.document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
  const rule = /@media \(max-width:560px\) \{[^@]*\.cplpcr-t td\[data-l\]:not\(:empty, \[data-l=Request\]\)::before \{ content:attr\(data-l\)/;
  check("\u2b50 the shared table draws the name on a narrow page, and never over a lone Request button", rule.test(css), css.length);
  check("the partner's page keeps no copy of its own", !/content:attr\(data-l\)/.test(read("cpl_pathways_partner.js")));
  p.w.close();
  const bad = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] ? "" : "  " + JSON.stringify(x[2]).slice(0, 300))));
  console.log((results.length - bad.length) + "/" + results.length + " passed"); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
