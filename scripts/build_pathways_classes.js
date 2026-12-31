#!/usr/bin/env node
/* The classes that lead to each credential a college gives credit for, small enough for every CPL Pathways route to read:
 * library/adult-ed-cpl-starting-points/classes_by_credential.json. Sam, 2026-12-30 (one pathway, five views): a pathway that
 * asks for a certification lists the classes that lead to it, adult schools and noncredit first.
 *
 * The rows are cpl_pathways_taught.js's own, so a route, the credentials list and a credential's page name the same classes.
 *   regions: [name]   colleges: { college: region }   schools: [[school, region, 1 for an adult school]]
 *   classes: { credential: [[school, class name]] }
 *
 *   node scripts/build_pathways_classes.js           write the file
 *   node scripts/build_pathways_classes.js --check   exit 1 when the file is not this build's
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "library/adult-ed-cpl-starting-points/classes_by_credential.json");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), json = (f) => JSON.parse(read(f));

async function build() {
  const D = json("library/adopt/adopt_data.json"), core = json("library/adult-ed-cpl-starting-points/caep_core.json");
  const style = { textContent: "" }, document = { getElementById: () => style, createElement: () => style, head: { appendChild() {} } };
  const window = { document, fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(core) }) };
  vm.runInNewContext(read("cpl_pathways_taught.js"), { window, document, Promise, console });
  await window.CPL_PATHWAYS_TAUGHT.read();
  const made = window.CPL_PATHWAYS_TAUGHT.of(D), rows = made.rows, credited = new Set(D.credentials.filter((c) => (c.a || []).length).map((c) => c.t));
  const regions = [], schools = [], colleges = {}, at = {}, classes = {};
  const place = (list, v) => { const i = list.indexOf(v); return i >= 0 ? i : list.push(v) - 1; };
  Object.keys(rows).filter((t) => credited.has(t) && rows[t].programs.length).sort().forEach((t) => {
    classes[t] = rows[t].programs.map((p) => {
      const k = [p.school, p.region, p.adult ? 1 : 0].join("|");
      if (!(k in at)) at[k] = schools.push([p.school, place(regions, p.region || ""), p.adult ? 1 : 0]) - 1;
      return [at[k], p.name];
    });
  });
  // The schools whose classes earn no credit yet stand in the list too: a search finds them by name.
  const others = Object.keys(rows).sort().filter((t) => !classes[t]).flatMap((t) => rows[t].programs).concat(made.rest.flatMap((g) => g.programs));
  others.forEach((p) => { const k = [p.school, p.region, p.adult ? 1 : 0].join("|"); if (!(k in at)) at[k] = schools.push([p.school, place(regions, p.region || ""), p.adult ? 1 : 0]) - 1; });
  const names = D.colleges.map((c) => c[0]).sort(), all = Object.values(rows).flatMap((r) => r.programs).concat(made.rest.flatMap((g) => g.programs));
  names.forEach((n) => { if (made.region(n)) colleges[n] = place(regions, made.region(n)); });
  /* Where each one stands, for the nearest. A college's own place is on file. An adult school's is not, so it takes the middle
     of its consortium's colleges, else of its county's, else of its region's: good to about a town in most places, so the
     pages order by it and print no miles. An online college (Calbright) stands nowhere and is never the nearest. */
  const site = {}, county = {}, points = {};
  json("prototype/cobi_front/college_summits.json").forEach(([n, lat, lon]) => { site[n] = [lat, lon]; });
  json("chatbox/college_geo.json").forEach((r) => { county[r.college] = r.county; });
  const middle = (list) => { const p = list.map((n) => site[n]).filter(Boolean); return p.length ? [0, 1].map((i) => Math.round(p.reduce((t, x) => t + x[i], 0) / p.length * 100) / 100) : null; };
  const of = { "North Orange Continuing Education": ["Cypress College", "Fullerton College"], "San Diego College of Continuing Education": ["San Diego City College", "San Diego Mesa College", "San Diego Miramar College"],
    // three consortia whose colleges list no noncredit class, so the inventory never says they belong
    "Gateway Adult Education Network": ["Merced College"], "Feather River Adult Education Consortium": ["Feather River College"], "Capital Adult Education Regional Consortium": ["American River College", "Cosumnes River College", "Folsom Lake College", "Sacramento City College"] };
  names.concat(schools.map((s) => s[0])).forEach((n) => {
    if (points[n]) return;
    const p = all.find((x) => x.school === n) || {}, mine = of[n.replace(/ Credit$/, "")];
    points[n] = middle(mine || [n]) || (names.includes(n) ? null : middle(of[p.joint] || names.filter((c) => p.joint && made.joint(c) === p.joint))
      || middle(names.filter((c) => p.county && county[c] === p.county)) || middle(names.filter((c) => p.region && made.region(c) === p.region)));
    if (!points[n]) delete points[n];
  });
  return { regions, colleges, schools, classes, points };
}

build().then((made) => {
  const text = JSON.stringify(made) + "\n", held = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  const n = Object.values(made.classes).reduce((a, c) => a + c.length, 0);
  console.log(Object.keys(made.classes).length + " credentials, " + n + " classes, " + made.schools.length + " schools and colleges, " + text.length + " bytes");
  if (process.argv.includes("--check")) process.exit(text === held ? 0 : 1);
  if (text !== held) fs.writeFileSync(OUT, text);
}).catch((e) => { console.error(e.stack || String(e)); process.exit(2); });
