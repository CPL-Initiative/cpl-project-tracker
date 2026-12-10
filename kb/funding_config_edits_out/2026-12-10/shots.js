// Screenshots of the public funding page (funding-model/) before and after this plan, for Sam's no-disruption
// rule (Dec 10, 2026, 7:36 AM PT): the page is rendered from the committed snapshot of the live row (before) and
// from the snapshot with plan.json applied (after), at 1440 and 390 widths, deviceScaleFactor 2. The page's one
// config read is answered from the file; every other Supabase read answers empty, the same both times, so the
// only difference is the plan's text. Nothing reaches the database.
//
//   node kb/funding_config_edits_out/2026-12-10/shots.js [outDir]
//   (from the repo root; PW_CHROMIUM names a browser binary when Playwright's own is not installed)
const fs = require("fs");
const path = require("path");
const http = require("http");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = __dirname;
const OUT = path.resolve(process.argv[2] || path.join(DIR, "screenshots"));
const before = JSON.parse(fs.readFileSync(path.join(DIR, "cpl_funding_config_436700c4.json"), "utf8"));
const plan = JSON.parse(fs.readFileSync(path.join(DIR, "plan.json"), "utf8"));
const after = JSON.parse(JSON.stringify(before));
plan.edits.forEach((e) => {
  const parent = e.path.slice(0, -1).reduce((d, k) => d[k], after);
  parent[e.path[e.path.length - 1]] = e.after;
});
const TYPES = { ".html": "text/html", ".js": "application/javascript", ".json": "application/json", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
        const idx = path.join(p, "index.html");
        if (fs.existsSync(idx)) { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(fs.readFileSync(idx)); }
        res.writeHead(404); return res.end();
      }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
      res.end(fs.readFileSync(p));
    }).listen(0, "127.0.0.1", () => resolve(srv));
  });
}

async function shoot(browser, base, label, config, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.route("**/*", (route) => {
    const u = route.request().url();
    if (u.startsWith(base)) return route.continue();
    if (/supabase\.co\/rest\/v1\/cpl_funding_config/.test(u))
      return route.fulfill({ status: 200, contentType: "application/json",
        body: JSON.stringify([{ config, updated_at: "2026-12-01 18:47:42.896649+00" }]) });
    if (/supabase\.co/.test(u)) return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    return route.abort();
  });
  await page.goto(base + "/funding-model/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const stem = path.join(OUT, label + "_" + width);
  await page.screenshot({ path: stem + "_page.jpg", fullPage: true, type: "jpeg", quality: 60 });
  // The changed passages, opened: the two new questions and the two reworded answers, the Timeline, the note.
  await page.evaluate(() => {
    const want = ["How does a college confirm its participation?", "What is the Noncredit CPL Lead attestation?",
      "Where is the Noncredit CPL Lead listed?", "What if our college doesn't offer noncredit courses?"];
    document.querySelectorAll("details").forEach((d) => {
      const s = d.querySelector("summary");
      if (!d.closest("#disbursement, #requirements, #questions")) return;
      if (d.classList.contains("cplfund-faq-item") ? s && want.includes(s.textContent.trim()) : true) d.open = true;
    });
  });
  for (const id of ["questions", "disbursement", "requirements"]) {
    const el = await page.$("#" + id);
    if (el) await el.screenshot({ path: stem + "_" + id + ".jpg", type: "jpeg", quality: 80 });
  }
  const facts = await page.evaluate(() => ({
    faq: document.querySelectorAll("#faq-body details.cplfund-faq-item").length,
    blank: Array.from(document.querySelectorAll("main [data-ptext], main [data-ftext]")).filter((e) => !e.textContent.trim()).map((e) => e.getAttribute("data-ptext") || e.getAttribute("data-ftext")),
    order: Array.from(document.querySelectorAll("main > [data-fsec]")).filter((s) => !s.hidden).map((s) => s.getAttribute("data-fsec")),
    links: Array.from(document.querySelectorAll("main a[href]")).length,
    review: /under review|preliminary/i.test(document.querySelector("main").innerText),
    scrollX: document.documentElement.scrollWidth > window.innerWidth,
  }));
  await ctx.close();
  return facts;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const base = "http://127.0.0.1:" + srv.address().port;
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const facts = {};
  for (const width of [1440, 390]) {
    facts["before_" + width] = await shoot(browser, base, "before", before, width);
    facts["after_" + width] = await shoot(browser, base, "after", after, width);
  }
  await browser.close();
  srv.close();
  fs.writeFileSync(path.join(OUT, "facts.json"), JSON.stringify(facts, null, 2) + "\n");
  console.log(JSON.stringify(facts));
})();
