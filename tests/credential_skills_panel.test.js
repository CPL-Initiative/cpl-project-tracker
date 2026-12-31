// The Credential Catalog side panel's "Skills" section (2026-12-16), fed by
// library/adopt/credential_skills.json, built by kb/_build_credential_skills_panel.py from the Credentials team's
// sidebar dataset (rebuilt 2026-12-15), keyed on normalized issuer + credential name.
//
// Guards:
//   - the section sits near the top of the panel, before the college tables, and quotes the issuer's lines with weights;
//   - the key ignores case, punctuation, ® ™ © and reads & as and, so "CompTIA Security+" and issuer variants still join;
//   - a credential with no sourced skills says so in one plain sentence; a framework-only credential links the model and
//     says the issuer does not link it;
//   - no insider words (Tier A/B/C, CTID, verbatim) reach the panel;
//   - a long list shows the first 8 lines and a real button, "Show all N lines", opens the rest and keeps focus;
//   - the source opens in a bottom bar on the page with Copy link, and Escape closes the bar before the panel;
//   - the analysis for faculty does not repeat the issuer's list when the section already shows it;
//   - the shipped file is small, carries no student counts, and every entry has lines or a framework link.
// Run from repo root: node tests/credential_skills_panel.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const PAGE = fs.readFileSync("library/adopt/index.html", "utf8");
const JS = fs.readFileSync("credential_key.js", "utf8") + "\n" + fs.readFileSync("library/adopt/adopt.js", "utf8");

const DATA = {
  counts: { settled: 5 },
  colleges: [["Alpha College", "Alpha", "Alpha CCD", "Bay Area (Region 3)", "B"]],
  sectors: { "11": "Computer Sciences", "51": "Health" },
  types: ["Credit By Exam", "Industry Certification"],
  credentials: [
    { t: "CompTIA Security+", i: "CompTIA", y: [1], s: "11", p: 3, a: [[0, 3, "CIS 75"]], m: [] },
    { t: "Emergency Medical Technician", i: "Fontana Adult School", y: [1], s: "51", p: 7, a: [[0, 7, "EMT 11"]], m: [] },
    { t: "10-Key Data Entry", i: "California Community Colleges", y: [0], s: "11", p: 1, a: [[0, 1, "BIT 375"]], m: [] },
    { t: "Advanced Water Treatment Operator (AWT3)", i: "", y: [1], s: "03", p: 3, a: [[0, 3, "WST 235"]], m: [] },
    { t: "POST Basic Academy", i: "California Commission on Peace Officer Standards and Training (POST)", y: [1], s: "43", p: 3, a: [[0, 3, "AJ 1"]], m: [] },
  ],
  review: [],
};
const post = [];
for (let i = 1; i <= 12; i++) post.push(["LD " + String(i).padStart(2, "0") + " Topic " + i, "domain", ""]);
const SKILLS = {
  schema: 1,
  skills: {
    "comptia|comptia security+": { t: "A", k: "exam objectives", u: "https://www.comptia.org/security", v: "all", s: [
      ["Identify, interpret, and support activities as part of the incident response process.", "statement", ""],
      ["General Security Concepts", "domain", "16%"]] },
    "fontana adult school|emergency medical technician": { t: "A", k: "NREMT", u: "https://www.nremt.org/emt", v: "some", s: [
      ["The entry-level EMT can safely transport to the appropriate facility.", "statement", ""],
      ["Primary Assessment", "domain", "39\u201343%"]] },
    "|advanced water treatment operator awt3": { t: "C", f: ["Water and Wastewater Competency Model", "https://credentialengineregistry.org/resources/ce-7b21", "keyword"] },
    "california commission on peace officer standards and training post|post basic academy": { t: "B", k: "learning domains", u: "https://post.ca.gov/domains", v: "all", s: post },
  },
};
const ALIGN = { cover: { colleges: 1, courses: 2 }, align: { "CompTIA Security+": {
  issuer_skills_kind: "exam domains", source: "https://comptia.example/securityplus",
  skills: [{ domain: "Security operations", weight: 28 }],
  courses: [{ college: "Alpha College", code: "CIS 75", title: "Security", mean: 0.5, slos: [] }], covered: 1, of: 1, confidence: 0.5 } } };

function load(opts) {
  opts = opts || {};
  const dom = new JSDOM(PAGE, { url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adopt/", runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  w.Element.prototype.scrollIntoView = function () {};
  w.fetch = function (url) {
    const ok = (b) => Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(b))) });
    const no = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    if (/credential_skills/.test(url)) return opts.skillsFail ? no() : ok(SKILLS);
    if (/credential_priority/.test(url)) return ok([]);
    if (/adopt_ai/.test(url)) return no();
    if (/adopt_more/.test(url)) return ok({ held: [], harvested: [] });
    if (/adopt_align/.test(url)) return ok(ALIGN);
    return ok(DATA);
  };
  w.requestAnimationFrame = (f) => setTimeout(f, 0);
  w.eval(JS);
  return new Promise((res) => setTimeout(() => res({ w, d: w.document }), 80));
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 40));
async function openByName(d, name) {
  const b = Array.from(d.querySelectorAll("button[data-open]")).find((x) => x.textContent.trim() === name);
  if (!b) throw new Error("no card " + name);
  b.click();
  await tick(120);
  return d.querySelector("#pn-body");
}

(async () => {
  const { w, d } = await load();
  let body = await openByName(d, "CompTIA Security+");
  let sec = body.querySelector("#pn-skills");
  check("the panel has a Skills section, quoted from the issuer", sec && sec.querySelector("h3").textContent === "Skills" && /Quoted from the issuer\./.test(sec.textContent));
  const kids = Array.from(body.children);
  const firstTable = kids.findIndex((k) => k.tagName === "TABLE" || k.querySelector && k.querySelector("table"));
  check("the section sits before the college tables", sec && (firstTable < 0 || kids.indexOf(sec) < firstTable));
  check("can-do statements and exam areas are labelled in plain words", Array.from(sec.querySelectorAll(".sk-sub")).map((x) => x.textContent).join("|") === "Abilities|Areas covered");
  check("the issuer's line is quoted", /incident response process/.test(sec.textContent));
  check("a weight reads as a share of the exam", /16% of the exam/.test(sec.textContent));
  check("no insider words in the panel", !/\bTier [ABC]\b|CTID|verbatim/i.test(body.textContent));
  check("the analysis for faculty does not repeat the issuer's list", !/Skills \(exam domains/.test(body.textContent));
  const src = sec.querySelector("[data-sk-src]");
  check("the source is a real button, not a new-tab link", src && src.tagName === "BUTTON");
  check("the source's spoken name starts with its visible words and names the site", src && src.textContent === "issuer\u2019s page" && src.getAttribute("aria-label") === "issuer\u2019s page on comptia.org");
  src.click();
  await tick();
  const bar = d.getElementById("sk-bar");
  check("the source opens in a bottom bar on the page", bar && bar.classList.contains("open") && bar.querySelector("iframe").getAttribute("src") === "https://www.comptia.org/security");
  check("the bar has Copy link and says where the new tab goes", /Copy link/.test(bar.textContent) && /Open in new tab/.test(bar.textContent));
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await tick();
  check("Escape closes the bar and leaves the panel open", !bar.classList.contains("open") && d.getElementById("ad-panel").classList.contains("open"));
  check("focus returns to the source button", d.activeElement === src);

  body = await openByName(d, "Emergency Medical Technician");
  sec = body.querySelector("#pn-skills");
  check("a weight range keeps its own dash", /39\u201343% of the exam/.test(sec.textContent));
  check("lines not matched word for word get a plain note", /Some lines come from a saved copy\. They did not match the issuer\u2019s page on December 15, 2026\./.test(sec.textContent));

  body = await openByName(d, "10-Key Data Entry");
  check("a credential with no sourced skills says so", /None from the issuer yet\./.test(body.querySelector("#pn-skills").textContent));

  body = await openByName(d, "Advanced Water Treatment Operator (AWT3)");
  sec = body.querySelector("#pn-skills");
  check("a framework-only credential links the model and says the issuer does not link it", /Water and Wastewater Competency Model/.test(sec.textContent) && /does not link it/.test(sec.textContent));

  body = await openByName(d, "POST Basic Academy");
  sec = body.querySelector("#pn-skills");
  let more = sec.querySelector("[data-sk-more]");
  check("a long list shows 8 lines first", sec.querySelectorAll("li").length === 8 && more && more.textContent === "Show all 12");
  more.click();
  await tick();
  sec = d.querySelector("#pn-skills");
  more = sec.querySelector("[data-sk-more]");
  check("Show all opens every line, and the button keeps focus", sec.querySelectorAll("li").length === 12 && more.textContent === "Show fewer" && d.activeElement === more);

  const f = await load({ skillsFail: true });
  body = await openByName(f.d, "CompTIA Security+");
  check("a failed read says so and the panel still stands", /Not loaded\. Reload the page\./.test(body.querySelector("#pn-skills").textContent) && /CompTIA Security\+/.test(body.textContent));

  const shipped = JSON.parse(fs.readFileSync("library/adopt/credential_skills.json", "utf8"));
  const keys = Object.keys(shipped.skills);
  check("the shipped file has entries", keys.length > 400);
  check("every entry has issuer lines or a framework link", keys.every((k) => (shipped.skills[k].s && shipped.skills[k].s.length) || (shipped.skills[k].f && shipped.skills[k].f[1])));
  check("every key is normalized issuer|name", keys.every((k) => /^[^|]*\|[^|]+$/.test(k) && k === k.toLowerCase()));
  check("the public file carries no student counts", !/students_served/.test(JSON.stringify(shipped)));
  check("the public file stays under 400 KB", fs.statSync("library/adopt/credential_skills.json").size < 400 * 1024);
  check("the builder script ships beside the other builders", fs.existsSync("kb/_build_credential_skills_panel.py"));

  let bad = 0;
  results.forEach(([n, ok]) => { console.log((ok ? "PASS " : "FAIL ") + n); if (!ok) bad++; });
  console.log((results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
