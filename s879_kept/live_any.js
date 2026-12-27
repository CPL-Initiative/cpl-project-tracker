const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(), PORT = process.argv[2];
  for (const wide of [1280, 390]) {
    const p = await (await b.newContext({ viewport: { width: wide, height: 1000 } })).newPage(), threw = [];
    p.on("pageerror", (e) => threw.push(String(e).slice(0, 120)));
    await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
    await p.goto("https://cpl-initiative.github.io/cpl-project-tracker/index.html?x=" + Date.now() + (process.argv[3] || "#commons"), { waitUntil: "domcontentloaded", timeout: 60000 });
    await p.waitForFunction(() => window.CPL_SESSION && window.CPL_CANONICAL_LISTS, null, { timeout: 60000 });
    await p.evaluate(() => { const S = window.CPL_SESSION, s = { access_token: "stand-in", email: "reviewer@example.org", expires_at: 4102444800 };
      S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s); window.dispatchEvent(new Event("cpl-session-changed")); });
    await p.waitForSelector(".ccol-table tbody tr", { state: "attached", timeout: 60000 }); await p.waitForTimeout(700);
    await p.keyboard.press("Escape");
    const out = { landed: await p.evaluate(() => location.hash), queue: await p.evaluate(() => [...document.querySelectorAll("#commons-root option")].map((o) => o.textContent).filter((t) => /agency|Statewide|course title|below 60|credit yet/.test(t))) };
    await p.evaluate(() => { const r = [...document.querySelectorAll(".ccol-table tbody tr")].find((t) => /ASE A8/.test(t.textContent)) || document.querySelector(".ccol-table tbody tr"); (r.querySelector("button, a, td")).click(); });
    await p.waitForTimeout(500);
    out.said = await p.evaluate(() => { const s = document.querySelector("#ccol-side, .ccol-side, .ccol-panel"); return s ? s.innerText.replace(/\n+/g, " | ").slice(0, 620) : "no panel"; });
    out.sideways = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(wide, JSON.stringify(out), threw.join("; "));
  }
  await b.close();
})().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
