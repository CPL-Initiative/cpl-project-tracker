// Resource Links and the window behind What is CPL? (resource_links.js; Sam, 2026-12-31: "add a 'What is CPL?' link at the
// top of most cobi views as standard...and make it a popup window that includes some common terms and abbreviations used",
// "just open the CPL Fact sheet in the popup with focus on that section"). THE FAILURE MODE THIS GUARDS: a window that opens
// on a section the Fact Sheet no longer has, a list that links a page the site does not publish, or a term with no meaning.
//   node tests/resource_links.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const SRC = fs.readFileSync("resource_links.js", "utf8"), SHEET = fs.readFileSync("fact-sheet/index.html", "utf8");
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const txt = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
function page(html) { const w = new JSDOM("<!doctype html><html><body>" + (html || "") + "</body></html>", { url: "https://page.test/", runScripts: "outside-only", pretendToBeVisual: true }).window; w.eval(SRC); return w; }
const press = (w, n) => n.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));

(async () => {
  // ── (a) a header that already holds the public list ──
  let w = page('<nav><button data-cplh-links aria-controls="p">Resource Links</button><div id="p"><ul class="cplh-nav"><li><a href="#">MAP</a></li></ul></div></nav>');
  w.eval(SRC); await new Promise((r) => setTimeout(r, 40));
  const said = [...w.document.querySelectorAll("#p li")].map((li) => txt(li.firstElementChild));
  check("⭐ (a) What is CPL? and Common terms come first in a page's own list, once", said.join() === "What is CPL?,Common terms,MAP", said);

  // ── (b) the list for a header that draws its own panel ──
  const L = w.CPL_LINKS, ul = w.document.createElement("ul"); ul.innerHTML = L.list("cfr-w");
  const allow = fs.readFileSync(".github/pages_allowlist.txt", "utf8").split("\n").map((l) => l.replace(/^publish\??\s+/, "").trim());
  const ours = L.LINKS.filter((x) => !/^https:/.test(x[0])).map((x) => x[0]);
  check("⭐ (b) every page of this site it names is on disk and published", ours.length === 4 && ours.every((u) => fs.existsSync(u + "index.html") && allow.some((a) => a && (u + "index.html").indexOf(a) === 0)), ours);
  check("(b) every item has a line beside it, and a link opens in its own tab", ul.children.length === L.LINKS.length + 2 && [...ul.children].every((li) => txt(li.querySelector("span"))) && [...ul.querySelectorAll("a")].every((a) => a.target === "_blank" && a.rel === "noopener"));
  check("(b) the file itself is published", allow.includes("resource_links.js"));

  // ── (c) the window ──
  press(w, w.document.querySelector('#p [data-cpllk="cpl"]'));
  const D = w.document.querySelector("dialog.cpllk"), f = D && D.querySelector("iframe");
  check("⭐ (c) What is CPL? opens the window on the Fact Sheet's own section, which the Fact Sheet has", D && D.open && txt(D.querySelector("h2")) === "What is CPL?" && /fact-sheet\/#what-is-cpl$/.test(f.getAttribute("src")) && /<section id="what-is-cpl"/.test(SHEET), f && f.getAttribute("src"));
  check("(c) the window's title takes the focus, and names it", w.document.activeElement === D.querySelector("#cpllk-h") && D.getAttribute("aria-labelledby") === "cpllk-h");
  // The Fact Sheet's real markup, as the frame would hold it.
  const s = new JSDOM(SHEET.replace(/<script[\s\S]*?<\/script>/g, "")).window.document;
  Object.defineProperty(f, "contentDocument", { configurable: true, value: s });
  f.dispatchEvent(new w.Event("load"));
  const sec = s.getElementById("what-is-cpl"), hidden = (n) => { for (; n && n.style; n = n.parentNode) if (n.style.display === "none") return true; return false; };
  check("⭐ (c) that section stands alone: no header, no other section, and its title once", !hidden(sec.querySelector("p")) && hidden(sec.querySelector("h2")) && hidden(s.querySelector("header.cplh")) && [...s.querySelectorAll("main > section")].every((x) => x === sec || hidden(x)));
  check("(c) a link in it opens in its own tab", [...sec.querySelectorAll("a[href]")].length > 0 && [...sec.querySelectorAll("a[href]")].every((a) => a.target === "_blank"));
  Object.defineProperty(f, "contentDocument", { configurable: true, get() { throw new Error("another site's copy"); } });
  f.dispatchEvent(new w.Event("load"));
  check("(c) where the page cannot be reached, the Fact Sheet stands whole and scrolls", f.style.height === "70vh", f.style.height);
  press(w, D.querySelector("[data-cpllk-close]"));
  check("(c) Close closes it", !D.open && !D.hasAttribute("open"));

  // ── (d) the terms ──
  press(w, w.document.querySelector('#p [data-cpllk="terms"]'));
  check("⭐ (d) Common terms opens the same window at the terms", w.document.querySelectorAll("dialog.cpllk").length === 1 && D.hasAttribute("open") && w.document.activeElement === D.querySelector("#cpllk-terms"));
  const T = L.TERMS, key = (t) => t[0].toLowerCase().replace(/[^a-z]/g, "");
  check("⭐ (d) every term has a meaning, and an abbreviation its full name", T.every((t) => /\.$/.test(t[2]) && t[2].length > 15 && (!/^[A-Z][A-Z-]+$/.test(t[0]) || t[1])), T.filter((t) => !/\.$/.test(t[2]) || (/^[A-Z][A-Z-]+$/.test(t[0]) && !t[1])));
  check("(d) in order, each once", T.every((t, i) => !i || key(T[i - 1]) < key(t)), T.map((t) => t[0]));
  check("(d) MAP is Mapping Articulated Pathways, and CPL is credit", /^Mapping Articulated Pathways$/.test(T.find((t) => t[0] === "MAP")[1]) && /^College credit/.test(T.find((t) => t[0] === "CPL")[2]));
  press(w, D);
  check("(d) a press outside the window closes it", !D.hasAttribute("open"));

  // ── (e) the look ──
  check("⭐ (e) no color of its own: each is a name the page holds", !/#[0-9a-f]{3,8}\b(?![\w-])/i.test(SRC.replace(/"#[^"]*"|'#[^']*'|\/#[^/]*\//g, "")) && ["--surface-opaque", "--text-body", "--text-strong", "--cobalt", "--border"].every((t) => SRC.includes("var(" + t + ",") && new RegExp("[;{\\s]" + t + ":").test(fs.readFileSync("index.html", "utf8"))));

  const bad = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] ? "" : "  " + JSON.stringify(x[2] === undefined ? "" : x[2]).slice(0, 400))));
  console.log((results.length - bad.length) + "/" + results.length + " passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
