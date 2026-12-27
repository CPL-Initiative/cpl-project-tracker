const { chromium } = require("playwright"), dir = __dirname;
(async () => { const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), bad = [];
  const shots = (process.argv[2] || "1440:front:0,390:front:0").split(",");
  await Promise.all(shots.map(async (x) => { const [w, view, n] = x.split(":"); const p = await b.newPage({ viewport: { width: +w, height: +w > 700 ? 900 : 844 } });
    p.on("pageerror", (e) => bad.push(x + " " + e.message)); p.on("requestfailed", (r) => { if (/^file/.test(r.url())) bad.push(x + " missing " + r.url().slice(-50)); });
    await p.goto("file://" + dir + "/publish/index.html"); if (view != "front") await p.click("#tour [data-go=" + view + "]"); await p.waitForTimeout(1500);
    if (+n) { await p.evaluate(() => 0); for (let i = 0; i < +n; i++) await p.waitForTimeout(7050); await p.waitForTimeout(1300); }
    const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (side > 0) bad.push(x + " sideways " + side);
    await p.screenshot({ path: dir + "/look_" + w + "_" + view + (n > 0 ? n : "") + ".jpg", type: "jpeg", quality: 70 }); }));
  console.log(bad.length ? bad.join(" | ") : "no problems"); await b.close(); })();
