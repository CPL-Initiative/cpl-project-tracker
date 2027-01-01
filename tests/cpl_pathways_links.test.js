// CPL Pathways: Resource Links in its own header (Sam, 2026-12-31: "add a 'What is CPL?' link at the top of most cobi
// views as standard", "maybe the best place for it would be under 'Resource Links'", "include that on all cobi headers").
//
// (a) the word stands in the header of the front page, before and after a side is chosen, and of a college's page;
// (b) a press opens the one list every header reads (resource_links.js), What is CPL? first, and loads that file once;
// (c) Escape and a press elsewhere close it, and Escape gives the word its focus back;
// (d) a list that does not load says so;
// (e) Tour stands beside it, a link to the slides the site serves (the lead, 2027-01-01: "linked on the current cpl pathways view").
// Run from repo root: `npm test` (or `node tests/cpl_pathways_links.test.js`).
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
// The site's own loader (tabs.js), for the one file asked for here: it runs the file, or leaves it out as a lost request does.
function loader(page, lost) { const asked = []; page.w.CPL_TABS.loadScript = (src, name, cb) => { asked.push(src); if (!lost) page.w.eval(fs.readFileSync(src, "utf8")); setTimeout(cb, 1); }; return asked; }

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function report() {
  const bad = results.filter((r) => !r[1]);
  results.forEach(([n, ok, why]) => { if (!ok) console.log("FAIL " + n + (why === undefined ? "" : " | " + JSON.stringify(why).slice(0, 300))); });
  console.log(`${results.length - bad.length}/${results.length} checks passed`);
  return bad.length;
}

(async () => {
  const word = (d) => Array.from(d.querySelectorAll("#tab-cpl-pathways .cplpf-bar button")).find((b) => b.textContent === "Resource Links");
  const list = (d) => d.getElementById("cplpf-links");
  const words = (d) => Array.from(list(d).querySelectorAll(".cplpf-item")).map((x) => (x.firstChild || x).textContent.trim());

  const p = await V.open({ hash: "#cpl-pathways" }), d = p.d || p.w.document, w = p.w;
  const settle = async () => { await V.tick(20); await p.settle(); await V.tick(20); };
  const asked = loader(p);
  check("(a) the front page's header holds Resource Links, closed, tied to its list", word(d) && word(d).getAttribute("aria-expanded") === "false"
    && word(d).getAttribute("aria-controls") === "cplpf-links" && list(d).hidden, word(d) && word(d).outerHTML);
  check("(a) it stands apart from View as, so it does not read as a fourth side", word(d) && !word(d).closest(".cplpf-who") && !!word(d).closest(".cplpf-more"));

  word(d).focus(); await p.press("Resource Links"); await settle();
  const got = words(d);
  check("(b) ⭐ a press opens the list, What is CPL? first and Common terms second", !list(d).hidden && word(d).getAttribute("aria-expanded") === "true"
    && got[0] === "What is CPL?" && got[1] === "Common terms", got);
  check("(b) then the public header's links, the Fact Sheet, MAP and the Catalog among them", ["CPL Fact Sheet", "MAP", "Credential Catalog"].every((x) => got.includes(x)), got);
  check("(b) each line says what it opens", Array.from(list(d).children).every((li) => li.querySelector("span") && li.querySelector("span").textContent.trim().length > 8));
  await p.press("Resource Links");
  check("(b) a second press closes it", list(d).hidden && word(d).getAttribute("aria-expanded") === "false");
  await p.press("Resource Links");
  check("(b) opened again it holds the list once, and the file was asked for once", words(d).length === got.length && asked.join() === "resource_links.js", [words(d).length, asked]);

  list(d).querySelector(".cplpf-item").focus();
  list(d).dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await settle();
  check("(c) ⭐ Escape closes it and gives the word its focus back", list(d).hidden && d.activeElement === word(d), d.activeElement && d.activeElement.textContent);
  await p.press("Resource Links");
  d.querySelector("#tab-cpl-pathways .cplpf-title").dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await settle();
  check("(c) a press elsewhere on the page closes it", list(d).hidden);

  const c = await V.open({ hash: "#cpl-pathways/college/" + encodeURIComponent(Object.keys(V.COLLEGES)[0] || "") }), cd = c.d || c.w.document;
  check("(a) a college's page holds the word too", !!word(cd));
  const tour = (d) => Array.from(d.querySelectorAll("#tab-cpl-pathways .cplpf-more a")).filter((a) => a.textContent === "Tour");
  check("(e) \u2b50 Tour stands beside Resource Links on both, one link to a page the site holds", [d, cd].every((x) => tour(x).length === 1 && tour(x)[0].nextElementSibling === word(x) && fs.existsSync(tour(x)[0].getAttribute("href") + "index.html")), [tour(d).length, tour(cd).length]);

  const n = await V.open({ hash: "#cpl-pathways" }), nd = n.d || n.w.document;
  loader(n, true); await n.press("Resource Links"); await V.tick(20);
  check("(d) a list that does not load says so", /did not load/.test(list(nd).textContent), list(nd).textContent);

  if (report()) process.exit(1);
  process.exit(0);
})().catch((e) => { report(); console.error(e); process.exit(1); });
