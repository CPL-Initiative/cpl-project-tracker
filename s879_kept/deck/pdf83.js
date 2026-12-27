const { chromium } = require("playwright"), D = require("./example_data.js");
const said = require("fs").existsSync(__dirname + "/slos_iwap4007.json") ? JSON.parse(require("fs").readFileSync(__dirname + "/slos_iwap4007.json", "utf8")) : D.side.slos;
const rows = [{ course_code: "IWAP 40.07", kind: "slo", outcomes: JSON.parse(require("fs").readFileSync(__dirname + "/slos_iwap4007.json", "utf8")), source_url: "https://cerritos.simplesyllabus.com/api2/doc-html/5d3lmfstq" }];
(async () => { const [, , PORT, OUT] = process.argv, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.route("**/kb/status/deck_numbers.json*", (r) => r.fulfill({ contentType: "application/json", body: require("fs").readFileSync(__dirname + "/real_numbers.json", "utf8") }));
  await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: /course_outcomes/.test(r.request().url()) && /course_code=in/.test(r.request().url()) ? JSON.stringify(rows) : "[]" }));
  await p.goto("http://127.0.0.1:" + PORT + "/index.html#commons/lists/slides", { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForSelector("#commons-deck h3", { timeout: 60000 }); await p.waitForTimeout(1200); await p.evaluate(() => { window.print = () => {}; document.getElementById("commons-deck-print-go").click(); });
  await p.pdf({ path: OUT, printBackground: true, preferCSSPageSize: true }); await b.close(); })().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
