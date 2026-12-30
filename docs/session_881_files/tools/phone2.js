const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const out = [];
  for (const [w, h, n] of [[390, 844, "phone"], [1100, 720, "small"]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 90)));
    await p.goto(process.argv[2], { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => document.querySelectorAll(".cfr-range svg path").length > 200, null, { timeout: 45000 });
    await p.waitForTimeout(700); await p.keyboard.press("Escape"); await p.waitForTimeout(600);
    await p.screenshot({ path: "/tmp/claude-0/s/191517059510/scratchpad/stud/n_" + n + "_mountains.jpg", type: "jpeg", quality: 60 });
    await p.click('.cfr-how [data-cfr-how="bars"]'); await p.waitForTimeout(1200);
    const read = () => p.evaluate(() => ({ per: Array.from(document.querySelectorAll(".cfr-per")).map(x => x.innerText), side: document.documentElement.scrollWidth - innerWidth, name: (x => x && getComputedStyle(x).fontSize)(document.querySelector(".cfr-name")) }));
    out.push([n, "bars", await read()]);
    await p.click('.cfr-how [data-cfr-how="names"]'); await p.waitForTimeout(2600); out.push([n, "names", await read(), errs.length]);
    await p.screenshot({ path: "/tmp/claude-0/s/191517059510/scratchpad/stud/m_" + n + "_bars.jpg", type: "jpeg", quality: 60 });
    await p.close();
  }
  console.log(JSON.stringify(out)); await b.close();
})();
