/* ONE BAR ON EVERY PAGE OF CPL PATHWAYS (Sam, 2027-01-01: "one search/question/anything bar and sierra handles the
   navigation and response...?"). The blue header of every view holds it, as the front page's door does, and no page has two.
   Bare words open their page and ask her nothing. A list narrows as the words are typed, and they leave with it. Anything
   else goes to her, with what is on the screen beside it. */
"use strict";
const V = require("./cpl_pathways_views_page.js");
const { open, txt } = V;
let pass = 0, fail = 0;
function check(name, ok, got) { if (ok) pass++; else { fail++; console.log("FAIL  " + name + (got === undefined ? "" : "  — " + JSON.stringify(got).slice(0, 400))); } }
const NORCO = "#cpl-pathways/college/Norco%20College";
(async () => {
  async function page(hash) {
    const p = await open({ hash }), asks = [];
    p.w.CPL_SIERRA_BAR = { setChip() {}, ask() { asks.push([].slice.call(arguments)); }, isOpen: () => false, close() {} };
    const field = () => p.bar().querySelector("input");
    return Object.assign(p, {
      asks, field,
      bars: () => [...p.root.querySelectorAll(".cplpf-find, .cplpf-door form")].length,
      boxes: () => [...p.root.querySelectorAll("input[type=search][id$=-find]")],
      type: async (words) => { field().focus(); field().value = words; field().dispatchEvent(new p.w.Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 260)); await p.settle(); },
      send: async (words) => { if (words !== undefined) field().value = words; p.bar().dispatchEvent(new p.w.Event("submit", { bubbles: true, cancelable: true })); for (let i = 0; i < 4; i++) await p.settle(); },
    });
  }

  // (a) where it stands
  let p = await page("#cpl-pathways");
  check("⭐ (a) the front page has its own door and no second bar", !p.bar() && p.bars() === 1, p.bars());
  for (const at of [NORCO, NORCO + "/search/welding", "#cpl-pathways/search/welding", NORCO + "/programs", "#cpl-pathways/credentials", "#cpl-pathways/colleges"]) {
    p.w.location.hash = at; await V.tick(30); await p.settle(); await p.settle();
    check("⭐ (a) one bar, in the blue header: " + decodeURIComponent(at), p.bars() === 1 && !!p.root.querySelector(".cplpf-band .cplpf-head > .cplpf-find") && txt(p.bar().querySelector(".cplpf-askl")) === "Search or ask Sierra", p.bars());
    check("⭐ (a) and no box of the page's own beside it: " + decodeURIComponent(at), p.boxes().every((b) => b.hidden), p.boxes().map((b) => b.id));
  }
  p.w.location.hash = "#cpl-pathways"; await V.tick(30); await p.settle();
  check("⭐ (a) going back to the front page takes it out again", !p.bar() && p.bars() === 1, p.bars());
  p.w.location.hash = "#cpl-pathways/guide"; await V.tick(30); await p.settle();
  check("(a) the guide asks its own questions", !p.bar());
  p.w.close();

  // (b) a list narrows as the words are typed
  p = await page("#cpl-pathways/programs");
  const all = p.boxes()[0].closest(".cplpw").querySelectorAll("tbody tr").length, rows = () => p.root.querySelectorAll(".cplpw tbody tr").length;
  check("(b) the bar's example is the list's own", /or a question$/.test(p.field().placeholder), p.field().placeholder);
  await p.type("weld");
  check("⭐ (b) typing narrows the list, and asks her nothing", p.boxes()[0].value === "weld" && rows() > 0 && rows() < all && !p.asks.length, [all, rows(), p.asks]);
  await p.send();
  check("⭐ (b) Search keeps the words and the list", p.field().value === "weld" && rows() < all && /\/programs/.test(p.at()) && !p.asks.length, [p.field().value, p.at()]);
  p.field().blur();
  p.w.location.hash = NORCO; await V.tick(30); await p.settle();
  check("⭐ (b) the words leave with the list", p.field().value === "", p.field().value);
  p.w.close();

  // (c) bare words, and a question
  p = await page(NORCO);
  await p.send("welding");
  check("⭐ (c) bare words open their page at the same college, and ask her nothing", p.at() === NORCO + "/search/welding" && !p.asks.length && p.field().value === "", [p.at(), p.asks]);
  const at = p.at();
  await p.send("How long does a request usually take?");
  check("⭐ (c) a question goes to her with what is on screen, and the page stays", p.asks.length === 1 && p.asks[0][0] === "How long does a request usually take?" && !!p.asks[0][2] && p.at() === at, [p.asks.map((a) => [a[0], a[2]]), p.at()]);
  await p.send("   ");
  check("(c) nothing typed is nothing asked", p.asks.length === 1 && p.w.document.activeElement === p.field());
  p.w.close();

  console.log(`\n${pass}/${pass + fail} checks passed: one bar on every page of CPL Pathways`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
