// The first moments of a visit to COBI (cobi_front.js, drawStill), measured in a browser.
//
// On a slow line the page arrives before its scripts do. Until the front can be drawn, the sky, the logo and the three
// figures stand still. This holds the page's last script back, and the file this week's sentences come from, measures what
// stands there, lets both come and measures again: nothing a reader has already seen may move or change. Until then CPL
// Analytics stays unseen, because Today is drawn above it. Seven states: Today wide, on a tablet, on a phone and on a small
// one, where the line under a figure takes two, a phone in a week without news, and an open view wide and on a phone. That
// line, with the goal and the average for each student, waits unseen until the figures are in. On a phone the week stands
// under the figures and the sky keeps its room from the start; without news it gives the room back as soon as it knows, so
// there only the script is held.
//
// It needs a browser, so `npm test` does not run it (tests/run.js runs *.test.js). `npm run a11y -- cobi-front` does.
const { WEEK, FILE } = require("./cobi_front_contrast.js");
const STATES = [
  { name: "Today", at: [1440, 900], figures: 3 },
  { name: "Today, tablet", at: [1024, 800], figures: 3 },
  { name: "Today, phone", at: [390, 844], figures: 3 },
  { name: "Today, small phone", at: [320, 700], figures: 3 },
  { name: "Today, phone, a week without news", at: [390, 844], figures: 3, quiet: true },
  { name: "a view", at: [1440, 900], hash: "#cpl-news", figures: 0 },
  { name: "a view, phone", at: [390, 844], hash: "#cpl-news", figures: 0 }
];

/* in the page: where each part that shows stands, what it says and how its letters look */
function places() {
  const g = document.createRange(), all = {};
  const put = (name, b, more) => { if (b.width > 0) all[name] = [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 10) / 10).concat(more || []).join(" "); };
  const letters = (n) => { const s = getComputedStyle(n.nodeType === 3 ? n.parentElement : n); return [s.color, s.fontSize, s.fontWeight, n.textContent.trim()]; };
  [["the band", ".header"], ["the sky", ".cfr-sky"], ["the seal", ".cfr-sky>img"], ["the logo", ".cfr-mark img"]].forEach(([name, q]) => { const n = document.querySelector(q); if (n) put(name, n.getBoundingClientRect()); });
  document.querySelectorAll(".cfr-fig").forEach((f, i) => {
    const number = document.createTreeWalker(f.querySelector(".cfr-big"), NodeFilter.SHOW_TEXT).nextNode(), name = f.querySelector(".cfr-say>span");
    g.selectNodeContents(number); put("number " + (i + 1), g.getBoundingClientRect(), letters(number));
    g.selectNodeContents(name); put("name " + (i + 1), g.getBoundingClientRect(), letters(name));
    put("mark " + (i + 1), f.querySelector(".cfr-say svg").getBoundingClientRect());
  });
  return { all, still: document.querySelectorAll(".cfr-still").length, under: Array.from(document.querySelectorAll(".cfr-under")).filter((n) => n.offsetHeight && getComputedStyle(n).visibility === "visible").length, analytics: getComputedStyle(document.querySelector("#cplAnalyticsWrapper")).visibility };
}

/* page: a Playwright page already at the front (index.html). It is left at the last state. */
module.exports = async function (page) {
  const url = page.url().split("#")[0], out = [];
  const html = await page.evaluate((u) => fetch(u).then((r) => r.text()), url), last = "/" + Array.from(html.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)).pop()[1];
  const isLast = (u) => u.pathname.endsWith(last);
  for (const s of STATES) {
    const say = (ok, detail) => out.push({ name: "the first moments, " + s.name + ": nothing moves when the front is drawn", ok, detail });
    let go;
    const held = new Promise((ok) => { go = ok; });
    await page.route(isLast, async (r) => { await held; await r.fallback(); });
    const week = async (r) => { if (!s.quiet) await held; await r.fulfill({ json: s.quiet ? { as_of: WEEK.as_of, since: null } : WEEK }); };
    await page.route(FILE, week);
    await page.setViewportSize({ width: s.at[0], height: s.at[1] });
    await page.goto("about:blank");
    await page.goto(url + (s.hash || ""), { waitUntil: "commit" });
    /* the figures stand, and the page has come as far as the script that is held */
    const stood = await page.waitForFunction((end) => document.querySelectorAll(".cfr-still .cfr-fig").length === 3 && Array.from(document.scripts).some((n) => n.src.includes(end)), last, { timeout: 20000 }).catch(() => null);
    if (s.quiet) await page.waitForFunction(() => !document.documentElement.hasAttribute("data-cfr-week"), null, { timeout: 20000 }).catch(() => null);
    const early = stood && await page.evaluate(places);
    go();
    const drawn = await page.waitForSelector("html.cfr-ready", { state: "attached", timeout: 20000 }).catch(() => null);
    if (s.figures && !s.quiet) await page.waitForSelector(".cfr-week .cfr-now", { timeout: 20000 }).catch(() => null);
    const late = drawn && await page.evaluate(places);
    await page.unroute(isLast); await page.unroute(FILE, week);
    if (!early || !late) { say(false, (early ? "the front was not drawn" : "nothing stood still") + " within 20 seconds"); continue; }
    const names = Object.keys(early.all), moved = names.filter((k) => early.all[k] !== late.all[k]).map((k) => k + ": " + early.all[k] + " -> " + late.all[k]);
    if (names.length !== 4 + 3 * s.figures) moved.push("only " + names.join(", ") + " stood");
    if (early.still !== 1 || late.still) moved.push("the still: " + early.still + ", then " + late.still);
    if (early.under || late.under !== s.figures) moved.push("the lines under the figures that show: " + early.under + ", then " + late.under);
    if (early.analytics !== "hidden" || late.analytics !== "visible") moved.push("CPL Analytics: " + early.analytics + ", then " + late.analytics);
    say(!moved.length, moved.length ? moved.join("; ") : names.length + " parts stayed in place");
  }
  return out;
};
