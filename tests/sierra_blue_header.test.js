// Sierra's page opens on the public header: the blue, the light and the seal behind her greeting and question box (Sam, 2026-12-27:
// "Let's make that a new standard for all of our public views").
//
// His October rulings stand everywhere else. The conversation and the side bar are white (2026-10-24: "White background for her as
// well"), and there is no header row (2026-10-27: "we can eliminate the whole header row, moving the links down to the footer"), so
// the header is a ground behind words that were already there. A page that spreads it, or loses it, still works and still passes
// contrast, so nothing errors. This holds:
//   (1) it shows on the arriving view of her own page, behind the greeting and the question box and nothing else;
//   (2) it leaves when a conversation starts, however one starts, and comes back with the greeting;
//   (3) it never shows in the side bar, nor where another page frames her, whatever is asked there;
//   (4) one class is the whole switch, on screen only, so without it every one of those views is the page as it was;
//   (5) its white and gold are the header's own, and Ask and the ring on the question box can be read and seen on it.
//
// Her real page runs here with its own scripts, alone, in the real side bar and in another site's frame. No question leaves the test:
// the answer is made here. Run: `npm test` (or `node tests/sierra_blue_header.test.js`).
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole, requestInterceptor } = require("jsdom");
const { TextEncoder, TextDecoder } = require("util");
const { blocks } = require("./public_links_rest_plain.test.js");

const ROOT = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const HTML = read("sierra/index.html"), CSS = read("sierra/sierra.css"), BAND = read("library/public_band.css");
const SITE = "https://cpl-initiative.github.io/cpl-project-tracker/";
const results = [];
const check = (name, ok, why) => results.push([name, !!ok, why]);
const until = async (test, ms) => { for (const end = Date.now() + (ms || 8000); Date.now() < end; await new Promise((r) => setTimeout(r, 10))) { let v = null; try { v = test(); } catch (e) { v = null; } if (v) return v; } return null; };

// The site, served to jsdom from this folder: pages and scripts, no style sheet and no picture, since nothing is drawn here.
const TYPE = { ".html": "text/html", ".js": "application/javascript" };
const site = () => ({ interceptors: [requestInterceptor((request) => {
  const at = request.url.startsWith(SITE) ? request.url.slice(SITE.length).split(/[?#]/)[0].replace(/(^|\/)$/, "$1index.html") : "", type = TYPE[path.extname(at)];
  return type ? new Response(read(at), { headers: { "Content-Type": type } }) : new Response("", { status: 404 });
})] });
const page = (html, url) => new JSDOM(html, { url, runScripts: "dangerously", pretendToBeVisual: true, resources: site(), virtualConsole: new VirtualConsole() }).window;
// Her page, ready to be asked, in the window it opened in.
async function ready(w) {
  const $ = (id) => w().document.getElementById(id);
  await until(() => w().CPL_SIERRA_PAGE && w().document.querySelectorAll(".s-try-q").length && w().document.activeElement === $("s-input"));
  const parts = ["event: text\ndata: " + JSON.stringify({ text: "An answer." }) + "\n\n", "event: done\ndata: {}\n\n"];
  Object.assign(w(), { TextEncoder, TextDecoder, fetch: () => { let i = 0; return Promise.resolve({ ok: true, status: 200, body: { getReader: () => ({ releaseLock() {},
    read: () => Promise.resolve(i < parts.length ? { value: new TextEncoder().encode(parts[i++]), done: false } : { value: undefined, done: true }) }) } }); } });
  return { w: w(), $, view: () => w().document.body.getAttribute("data-view"), header: () => ["cpl-band", "cpl-band-words"].filter((c) => $("s-top").classList.contains(c)).length,
    answered: () => until(() => /An answer/.test($("s-log").textContent) && !$("s-send").disabled) };
}
const alone = (query) => { const w = page(HTML, SITE + "sierra/" + query); return ready(() => w); };
const framed = (at, src) => { const w = page('<!doctype html><iframe id="f" src="' + src + '"></iframe>', at); return ready(() => w.document.getElementById("f").contentWindow); };
const sideBar = async () => { const w = page('<!doctype html><html data-theme="light"><body><main>A page</main><script src="../sierra/sidebar.js"></script></body></html>', SITE + "library/");
  (await until(() => w.document.getElementById("sbar-chip"))).click(); return ready(() => w.document.querySelector(".sbar-frame").contentWindow); };
const START = {
  "Ask": (p) => { p.$("s-input").value = "What is CPL?"; p.$("s-form").dispatchEvent(new p.w.Event("submit", { bubbles: true, cancelable: true })); },
  "Enter": (p) => { p.$("s-input").value = "What is CPL?"; p.$("s-input").dispatchEvent(new p.w.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); },
  "a starter question": (p) => p.w.document.querySelector(".s-try-q").click(),
};

(async () => {
  // (1)
  const own = await alone("");
  check("(1) her own page opens on the header", own.header() === 2 && own.view() === "arriving", own.$("s-top").className);
  const inside = [...own.$("s-top").children].filter((e) => e.tagName !== "SCRIPT").map((e) => e.className);
  check("(1) it holds the greeting and the question box, and nothing else", inside.join() === "s-hello,s-frame" && own.$("s-top").contains(own.$("s-input")), inside);
  check("(1) it is a ground and no header row: no link, no logo, no theme words on it", !own.w.document.querySelector("header") && !own.$("s-top").querySelector("a, img, [data-theme-pick]"));
  check("(1) an address with a question in it opens on it too", (await alone("?ask=What%20is%20CPL%3F")).header() === 2);
  check("(1) an address that only looks like the side bar's does as well", (await alone("?panel=10")).header() === 2);

  // (2)
  for (const [how, start] of Object.entries(START)) {
    const p = await alone("");
    start(p);
    check("(2) " + how + " starts a conversation and the header is gone at once, before an answer", p.view() === "asking" && p.header() === 0, p.$("s-top").className);
    check("(2) it stays gone when the answer to " + how + " arrives", await p.answered() && p.header() === 0, p.$("s-log").textContent);
    p.$("s-new").click();
    check("(2) New question brings the greeting back, and the header with it", p.view() === "arriving" && p.header() === 2, p.$("s-top").className);
  }

  // (3)
  const NEVER = { "the side bar": sideBar, "the side bar's address, opened alone": () => alone("?theme=dark&panel=1"),
    "a page on this site that frames her": () => framed(SITE + "library/", SITE + "sierra/"), "another site's page that frames her": () => framed("https://example.org/", SITE + "sierra/?ctx=external") };
  for (const [where, at] of Object.entries(NEVER)) {
    const p = await at();
    check("(3) no header in " + where, p.view() === "arriving" && p.header() === 0, p.$("s-top").className);
    START.Ask(p); const said = await p.answered(); p.$("s-new").click();
    check("(3) nor when New question brings the greeting back in " + where, said && p.view() === "arriving" && p.header() === 0, p.$("s-top").className);
  }
  const top = HTML.slice(HTML.indexOf('id="s-top"'));
  check("(3) it is taken off before anything in it is drawn", top.indexOf("<script>") > 0 && top.indexOf("<script>") < top.indexOf("<section"));

  // (4)
  const all = blocks(CSS), mine = all.filter((b) => /\.s-top\b/.test(b.sel)), plain = mine.filter((b) => !/\.s-top\.cpl-band\b/.test(b.sel));
  check("(4) without the class the wrapper draws no box", plain.length === 1 && plain[0].sel === ".s-top" && plain[0].body.trim() === "display: contents;" && !plain[0].around.length, plain);
  const loose = mine.filter((b) => !plain.includes(b)).filter((b) => b.around.join() !== "@media screen");
  check("(4) every rule of the header is on screen only: paper keeps navy words on white", mine.length > 3 && !loose.length, loose.map((b) => b.sel));
  const leak = all.filter((b) => /--(on-)?band/.test(b.body) && !/^\.s-top\.cpl-band\b/.test(b.sel));
  check("(4) no rule outside the header uses its colors", !leak.length, leak.map((b) => b.sel));

  // (5)
  const says = mine.map((b) => b.sel + "{" + b.body + "}").join(" "), color = (name) => (new RegExp("--" + name + ":(#[0-9A-F]{6})", "i").exec(BAND) || [])[1];
  check("(5) her words are the header's white, her rule and Ask its gold, and Ask's words its blue",
    /--sierra-title: var\(--on-band\); --sierra-ghost: var\(--on-band\); --sierra-gold: var\(--band-gold\)/.test(says) &&
    /--sierra-heading: var\(--band-gold\); --sierra-on-heading: var\(--band\)/.test(says) && /\.s-top\.cpl-band p\{ color: var\(--on-band\); \}/.test(says), says);
  check("(5) the ring on the question box is the header's white", /\.s-top\.cpl-band \.s-input:focus-visible\{ outline-color: var\(--on-band\); \}/.test(says));
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(color(a)), lum(color(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  check("(5) Ask reads on its gold (4.5), and the gold and the ring show on the blue (3)", ratio("band", "band-gold") >= 4.5 && ratio("band-gold", "band") >= 3 && ratio("on-band", "band") >= 3,
    [ratio("band", "band-gold"), ratio("on-band", "band")]);

  let pass = 0;
  for (const [n, ok, why] of results) { console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || why === undefined ? "" : "  -> " + JSON.stringify(why))); if (ok) pass++; }
  console.log("\nsierra_blue_header.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e && (e.stack || e.message || e)); process.exit(1); });
