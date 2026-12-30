// My own look at the front page's names and bars: node check.js <port>
const { chromium } = require("playwright");
const port = process.argv[2] || "8951";
const base = /^http/.test(port) ? port : "http://127.0.0.1:" + port + "/index.html";
(async () => {
  const b = await chromium.launch();
  const one = async (w, h, scheme, reduced) => {
    const cx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: reduced ? "reduce" : "no-preference" });
    const p = await cx.newPage(); const errs = [];
    p.on("pageerror", e => errs.push(String(e).slice(0, 160)));
    await p.goto(base, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => document.querySelectorAll(".cfr-range svg path").length > 200, null, { timeout: 45000 });
    await p.waitForTimeout(800);
    /* the First Light greeting of a first visit: closed as a reader closes it */
    await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".cplfl-overlay.open"), null, { timeout: 5000 }).catch(() => {});
    await p.waitForTimeout(500); p.setDefaultTimeout(6000);
    const say = {};
    const state = () => p.evaluate(() => {
      const q = s => Array.from(document.querySelectorAll(s));
      const range = document.querySelector(".cfr-range"), r = range.getBoundingClientRect();
      const names = q(".cfr-name").map(n => n.getBoundingClientRect());
      const over = q(".cfr-lead .cfr-fig, .cfr-how .cfr-w").map(n => n.getBoundingClientRect());
      const hit = names.filter(n => over.some(o => n.left < o.right && n.right > o.left && n.top < o.bottom && n.bottom > o.top)).length;
      let touching = 0; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < Math.min(names.length, i + 4); j++) { const a = names[i], c = names[j]; if (a.left < c.right - 0.5 && a.right > c.left + 0.5 && a.top < c.bottom && a.bottom > c.top) touching++; }
      return { look: document.documentElement.getAttribute("data-cfr-look"), names: names.length, onWords: hit, touching, cap: (document.querySelector(".cfr-cap") || {}).textContent, body: document.documentElement.scrollWidth - innerWidth, swipes: range.classList.contains("cfr-swipes"),
        pressed: q(".cfr-how [aria-pressed=true]").map(n => n.textContent).join("+"), ridges: q(".cfr-ridge").length, band: Math.round((document.querySelector(".header") || document.body).getBoundingClientRect().height), tag: q(".cfr-tag").length };
    });
    say.start = await state();
    await p.click('.cfr-how [data-cfr-how="names"]'); await p.waitForTimeout(400); say.names = await state();
    await p.click('.cfr-how [data-cfr-how="bars"]'); await p.waitForTimeout(1300); say.barsNames = await state();
    const at = await p.evaluate(() => { const r = document.querySelector(".cfr-range").getBoundingClientRect(); return [r.left + Math.min(r.width * 0.347, 300), r.bottom - r.height * 0.5]; });
    await p.mouse.move(at[0], at[1]); await p.waitForTimeout(250);
    say.tip = await p.evaluate(() => { const t = document.querySelector(".cfr-tip"); return t && !t.hidden ? t.innerText.replace(/\n+/g, " | ") : null; });
    await p.focus('.cfr-range [role="slider"], .cfr-range[role="slider"]').catch(() => { say.focus = "no slider"; });
    await p.keyboard.press("Home"); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(150);
    say.keys = await p.evaluate(() => { const s = document.querySelector('[role="slider"]'); return s && (s.getAttribute("aria-valuetext") || "").slice(0, 150); });
    await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    say.closed = await p.evaluate(() => { const t = document.querySelector(".cfr-tip"); return !t || t.hidden; });
    await p.click('.cfr-how [data-cfr-how="names"]'); await p.waitForTimeout(400); say.bars = await state();
    await p.click('.cfr-how [data-cfr-how="mountains"]'); await p.waitForTimeout(1300); say.back = await state();
    say.same = JSON.stringify(say.back) === JSON.stringify(say.start);
    say.errs = errs;
    console.log(w + "x" + h + " " + scheme + (reduced ? " still" : ""), JSON.stringify(say));
    await cx.close();
  };
  process.on("unhandledRejection", e => { console.log("STOPPED", String(e).slice(0, 300)); process.exit(1); });
  await Promise.all([one(1440, 900, "light", false), one(1100, 800, "light", true), one(390, 844, "light", false)]);
  await b.close();
})();
