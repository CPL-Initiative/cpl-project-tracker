const { chromium } = require("playwright");
(async () => { const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), errs = [];
  for (const [n, w] of [["wide", 1440], ["phone", 390]]) { const p = await b.newPage({ viewport: { width: w, height: 900 } }); p.on("pageerror", (e) => errs.push(e.message)); await p.goto("file://" + __dirname + "/index.html"); await p.waitForTimeout(350);
    for (const v of ["student", "college"]) { await p.click("#v-" + v); for (const s of ["before", "apprenticeship", "associate", "bachelor", "career"]) { await p.click(`[data-stop=${s}]`);
      const m = await p.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth - innerWidth, document.querySelectorAll(".card").length, document.querySelectorAll(".card .chips .word").length]);
      console.log(n, v, s, m.join(" ")); if ((n === "wide" && ((v === "student" && s !== "associate" && s !== "career") || (v === "college" && s === "associate")))) await p.screenshot({ path: `${__dirname}/m_${v}_${s}.jpg`, type: "jpeg", quality: 55, fullPage: true }); } } }
  console.log("errors", errs.length, errs[0] || ""); await b.close(); })();
