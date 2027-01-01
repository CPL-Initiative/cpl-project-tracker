// The words over COBI's sky (cobi_front.js), measured where they stand.
//
// The menu, the three figures, this week in the colleges, the college names and the logo stand on a painted sky with light in
// it, so no pair of colors can say whether they read. This hides the letters, keeps the soft glow behind them, takes a picture
// and measures what is behind each one: the lowest twentieth of its box must clear 4.5, or 3 for letters of 24 pixels and up
// and for the logo. This week's words are white at every size and take turns in one place, so they must clear 4.5 on the
// lightest dot anywhere one of them can stand. The bars are measured the same way: each of their three colors must clear 3 on
// the lightest sky anywhere a bar can stand. Twenty-nine states: wide, tablet and phone, light and dark, 2030, one ridge
// alone, every college's name, the bars, the longest week, and views that are open.
//
// It needs a browser, so `npm test` does not run it (tests/run.js runs *.test.js). `npm run a11y -- cobi-front` does, and
// so does this, from the root of the repository:
//   node tests/cobi_front_contrast.js            PLAYWRIGHT_CHROMIUM names the browser where it is not the default one
const WORDS = ".cfr-week h2,.cfr-lines,.cfr-turns .cfr-w,.cfr-bar .cfr-w,.cfr-menu .cfr-w,.cfr-shelf .cfr-w,.cfr-big .cfr-w,.cfr-say span,.cfr-to,.cfr-per,.cfr-yr .cfr-w,.cfr-how .cfr-w,.cfr-tag,.cfr-name";
const HIDE = ".cfr-bar .cfr-w,.cfr-menu *,.cfr-shelf *,.cfr-lead *,.cfr-week *,.cfr-how *,.cfr-tag,.cfr-name{color:transparent!important}.cfr-say svg,.cfr-way{visibility:hidden}.cfr-mark img{opacity:0!important}.cfr-menu .cfr-w{border-color:transparent!important}";
// The logo's letters are white, and its dot is the gold of the drawing (cobi_front/cobi_logo_on_blue.svg).
const DOT = { x: 0.9, y: 0.11, w: 0.06, h: 0.16, color: "rgb(249,198,74)" };
/* The longest sentences the week's file can hold (kb/_build_front_week.py names three colleges for a figure, at most). The file
   changes every day and a quiet week has none, so the front's checks stand this one in for it. */
const WEEK = { as_of: "2026-12-31", since: "2026-12-24", moved: 115, students: [["Los Angeles Trade Technical College", 1118], ["City College of San Francisco", 1027], ["San Bernardino Valley College", 884]],
  applied: [["Los Angeles Southwest College", 12480], ["Cerro Coso Community College", 11275], ["Lake Tahoe Community College", 10236]], transcribed: [["Los Angeles Mission College", 9418], ["Los Angeles Pierce College", 8277], ["Los Angeles Valley College", 7106]],
  reached: [["Los Angeles Southwest College", 11]] }, FILE = "**/kb/status/front_week.json";
const press = (...s) => (page) => page.evaluate((all) => all.forEach((q) => document.querySelector(q).click()), s), NAMES = "[data-cfr-how=names]", BARS = "[data-cfr-how=bars]";
const STATES = [
  { name: "home", at: [1440, 900], least: 30 },
  { name: "home, dark", at: [1440, 900], dark: true, least: 30 },
  { name: "home, 1920 wide", at: [1920, 1000], least: 30 },
  { name: "home, tablet", at: [1024, 800], least: 25 },
  { name: "home, phone", at: [390, 844], least: 13 },
  { name: "home, phone, dark", at: [390, 844], dark: true, least: 13 },
  { name: "2030", at: [1440, 900], then: press("[data-cfr-ahead]"), least: 22 },
  { name: "students alone", at: [1440, 900], then: press(".cfr-say[data-cfr-ridge=s]"), least: 22 },
  { name: "transcribed alone", at: [1440, 900], then: press(".cfr-say[data-cfr-ridge=t]"), least: 22 },
  { name: "every name", at: [1440, 900], then: press(NAMES), least: 135 },
  { name: "every name, dark", at: [1440, 900], dark: true, then: press(NAMES), least: 135 },
  { name: "every name, 1920 wide", at: [1920, 1080], then: press(NAMES), least: 135 },
  { name: "every name, phone", at: [390, 1040], then: press(NAMES), least: 40 },
  { name: "bars", at: [1440, 900], then: press(BARS), bars: true, least: 25 },
  { name: "bars, dark", at: [1440, 900], dark: true, then: press(BARS), bars: true, least: 25 },
  { name: "bars, 2560 wide", at: [2560, 1300], then: press(BARS), bars: true, least: 25 },
  { name: "bars, 2560 wide, dark", at: [2560, 1300], dark: true, then: press(BARS), bars: true, least: 25 },
  { name: "bars and names", at: [1440, 900], then: press(BARS, NAMES), bars: true, least: 135 },
  { name: "bars and names, dark", at: [1440, 900], dark: true, then: press(BARS, NAMES), bars: true, least: 135 },
  { name: "bars and names, phone", at: [390, 1040], then: press(BARS, NAMES), bars: true, least: 40 },
  { name: "the longest week", at: [1440, 900], week: WEEK, least: 30 },
  { name: "the longest week, dark", at: [1440, 900], dark: true, week: WEEK, least: 30 },
  { name: "the longest week beside the figures, on the narrowest window for it", at: [901, 800], week: WEEK, least: 25 },
  { name: "the longest week, phone", at: [390, 844], week: WEEK, least: 13 },
  { name: "the longest week, small phone, dark", at: [320, 800], dark: true, week: WEEK, least: 13 },
  { name: "a view", at: [1440, 900], hash: "#implementation-funding", least: 14 },
  { name: "a view, dark", at: [1440, 900], hash: "#implementation-funding", dark: true, least: 14 },
  { name: "a view in the longest group", at: [1440, 900], hash: "#our-process", least: 24 },
  { name: "a view in the longest group, tablet", at: [1024, 800], hash: "#our-process", least: 24 }
];

async function boxes(page) {
  return page.evaluate(([words, dot]) => {
    /* the letters themselves, without the space around them or the words kept for a screen reader */
    const own = (n) => {
      const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), g = document.createRange(), all = [];
      while (walk.nextNode()) if (!walk.currentNode.parentElement.closest(".cfr-vh") && walk.currentNode.data.trim()) { g.selectNodeContents(walk.currentNode); all.push(...g.getClientRects()); }
      const x = Math.min(...all.map((r) => r.left)), y = Math.min(...all.map((r) => r.top)), right = Math.max(...all.map((r) => r.right)), bottom = Math.max(...all.map((r) => r.bottom));
      return { x, y, left: x, top: y, right, bottom, width: right - x, height: bottom - y };
    };
    /* a phone keeps four words at the foot of the window, and what stands behind them is read once it is scrolled up */
    const dock = document.querySelector(".cfr-dock"), foot = dock && dock.offsetHeight ? dock.getBoundingClientRect().top : innerHeight;
    const list = Array.from(document.querySelectorAll(words)).filter((n) => {
      const r = own(n), s = getComputedStyle(n);
      return r.width > 4 && r.height > 4 && r.top >= 0 && r.bottom < foot && r.left >= 0 && r.right <= innerWidth && s.visibility !== "hidden" && s.opacity !== "0";
    }).map((n) => { const r = own(n), s = getComputedStyle(n); return { says: n.textContent.trim().slice(0, 30), x: r.x, y: r.y, w: r.width, h: r.height, color: s.color, all: !!n.closest(".cfr-week"), need: parseFloat(s.fontSize) >= 24 && !n.closest(".cfr-week") ? 3 : 4.5 }; });
    const g = document.querySelector(".cfr-mark img").getBoundingClientRect();
    list.push({ says: "the logo's letters", x: g.x, y: g.y, w: g.width, h: g.height, color: "rgb(255,255,255)", need: 3 },
      { says: "the logo's dot", x: g.x + g.width * dot.x, y: g.y + g.height * dot.y, w: g.width * dot.w, h: g.height * dot.h, color: dot.color, need: 3 });
    return list;
  }, [WORDS, DOT]);
}
async function behind(page, list) {
  const shot = (await page.screenshot()).toString("base64");
  return page.evaluate(async ([src, all]) => {
    const im = new Image(); im.src = "data:image/png;base64," + src; await im.decode();
    const c = document.createElement("canvas"), k = im.width / innerWidth; c.width = im.width; c.height = im.height;
    const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (r, q, b) => 0.2126 * lin(r) + 0.7152 * lin(q) + 0.0722 * lin(b);
    return all.map((o) => {
      const m = o.color.match(/[\d.]+/g).map(Number), a = lum(m[0], m[1], m[2]), d = g.getImageData(o.x * k, o.y * k, Math.max(1, o.w * k), Math.max(1, o.h * k)).data, v = [];
      for (let i = 0; i < d.length; i += 16) { const l = lum(d[i], d[i + 1], d[i + 2]); v.push((Math.max(a, l) + 0.05) / (Math.min(a, l) + 0.05)); }
      v.sort((x, y) => x - y);
      return { says: o.says, need: o.need, got: v[o.all ? 0 : Math.floor(v.length * 0.05)] };
    });
  }, [shot, list]);
}
/* the three colors of the bars, each on the lightest pixel of the sky from the first column to the last and from the top of
   the tallest bar to the foot, with the range itself left out of the picture */
async function bars(page) {
  const area = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('.cfr-ridge>path[fill*="cfr-m"]'), (n) => n.getBoundingClientRect()).filter((r) => r.height > 0), ink = document.createElement("canvas").getContext("2d");
    const x = Math.max(0, Math.min(...all.map((r) => r.left))), y = Math.min(...all.map((r) => r.top));
    return { clip: { x, y, width: Math.min(innerWidth, Math.max(...all.map((r) => r.right))) - x, height: Math.min(innerHeight, Math.max(...all.map((r) => r.bottom))) - y },
      colors: [["students", 1], ["units applied", 2], ["units transcribed", 3]].map(([says, n]) => { ink.fillStyle = getComputedStyle(document.querySelector("#cfr-m" + n + " stop")).stopColor; ink.fillRect(0, 0, 1, 1); return { says: "the bars for " + says, rgb: [...ink.getImageData(0, 0, 1, 1).data].slice(0, 3) }; }) };
  });
  const style = await page.addStyleTag({ content: ".cfr-range *{visibility:hidden!important}" }), shot = (await page.screenshot({ clip: area.clip })).toString("base64");
  await style.evaluate((n) => n.remove());
  return page.evaluate(async ([src, colors]) => {
    const im = new Image(); im.src = "data:image/png;base64," + src; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (r, q, b) => 0.2126 * lin(r) + 0.7152 * lin(q) + 0.0722 * lin(b), d = g.getImageData(0, 0, im.width, im.height).data;
    let sky = 0;
    for (let i = 0; i < d.length; i += 4) sky = Math.max(sky, lum(d[i], d[i + 1], d[i + 2]));
    return colors.map((o) => ({ says: o.says, need: 3, got: (lum(...o.rgb) + 0.05) / (sky + 0.05) }));
  }, [shot, area.colors]);
}

/* page: a Playwright page already at the front (index.html). It is left at the last state. */
async function measure(page, only) {
  const url = page.url().split("#")[0], out = [];
  await page.addInitScript(() => { try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* no storage: the greeting closes itself */ } });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const s of STATES) {
    if (only && !s.name.includes(only)) continue;
    await page.setViewportSize({ width: s.at[0], height: s.at[1] });
    await page.goto("about:blank");
    const week = (r) => r.fulfill({ json: s.week });
    if (s.week) await page.route(FILE, week);
    await page.goto(url + (s.hash || ""), { waitUntil: "load" });
    if (!await page.waitForSelector("html.cfr-ready .cfr-range svg path", { state: "attached", timeout: 15000 }).catch(() => null)) { out.push({ name: "words over the sky, " + s.name, ok: false, detail: "the front or its ridges did not draw" }); continue; }
    await page.evaluate((dark) => window.CPL_THEME.set(dark ? "dark" : "light"), !!s.dark);
    if (s.then) await s.then(page);
    await page.waitForTimeout(700);
    const list = await boxes(page), style = await page.addStyleTag({ content: HIDE });
    await page.waitForTimeout(150);
    const res = (await behind(page, list)).concat(s.bars ? await bars(page) : []), low = res.filter((r) => !(r.got >= r.need)), least = res.reduce((a, b) => (b.got / b.need < a.got / a.need ? b : a)), few = res.length < s.least || s.week && list.filter((r) => r.all).length !== 4;
    await style.evaluate((n) => n.remove());
    if (s.week) await page.unroute(FILE, week);
    out.push({ name: "words over the sky, " + s.name, ok: !low.length && !few,
      all: res, detail: res.length + " measured" + (few ? ", " + s.least + " expected" + (s.week ? ", and the week's heading, its sentences, Next and See all among them" : "") : "") + ", closest " + least.got.toFixed(2) + " of " + least.need + " (" + least.says + ")" + (low.length ? "; under: " + low.map((r) => r.says + " " + r.got.toFixed(2) + " of " + r.need).join(", ") : "") });
  }
  return out;
}
module.exports = Object.assign(measure, { behind, WEEK, FILE });   /* behind: also read for the band of College Collections (a11y.config.js) */

if (require.main === module) (async function () {
  const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright");
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp" };
  const server = http.createServer((q, r) => { const f = path.join(process.cwd(), path.normalize(decodeURIComponent(q.url.split(/[?#]/)[0]))); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : b); }); });
  await new Promise((ok) => server.listen(Number(process.env.PORT) || 0, "127.0.0.1", ok));
  const here = "http://127.0.0.1:" + server.address().port, browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined });
  const page = await browser.newPage();
  await page.route((u) => !u.href.startsWith(here), (r) => r.abort());
  await page.goto(here + "/index.html");
  const out = await measure(page, process.argv[2]);
  out.forEach((k) => console.log((k.ok ? "ok   " : "FAIL ") + k.name + ": " + k.detail));
  await browser.close(); server.close();
  process.exit(out.length && out.every((k) => k.ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
