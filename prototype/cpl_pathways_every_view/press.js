// Presses through every view the way a person would (its own words, not the strip), as a student and as a college, wide and phone.
const { chromium } = require("playwright"); const dir = __dirname;
(async () => { const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); const bad = [];
  await Promise.all([["student", 1440, 900], ["college", 1440, 900], ["student", 390, 844], ["college", 390, 844]].map(async ([who, w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on("pageerror", (e) => bad.push(who + w + " " + e.message)); await p.goto("file://" + dir + "/index.html"); await p.waitForTimeout(500);
    if (who == "college") await p.click("#v-college");
    const seen = [], look = async (name) => { const m = await p.evaluate(() => ({ t: document.getElementById("title").textContent, side: document.documentElement.scrollWidth - innerWidth, h: document.documentElement.scrollHeight, trail: [...document.querySelectorAll("#trail li")].map((x) => x.textContent).join(" / "), small: [...document.querySelectorAll("button")].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 24).length })); if (m.side > 0 || m.small) bad.push(who + w + " " + name + " side " + m.side + " small " + m.small); seen.push(name + ":" + m.h); await p.screenshot({ path: dir + "/s_" + who + "_" + w + "_" + name + ".jpg", type: "jpeg", quality: 70, fullPage: true }); return m; };
    const press = async (sel, name) => { try { await p.locator(sel).first().click({ timeout: 4000 }); } catch (e) { bad.push(who + w + " could not press " + sel); } await p.waitForTimeout(120); return look(name); };
    await look("1front"); let m;
    if (who == "student") { await press("#page .go", "2search"); await press("#page .rows [data-go=pathway]", "4pathway"); await press("#trail [data-go=college]", "3college"); await press("#page .rows [data-go=pathway]", "4pathway"); }
    else { await press("#page .go", "3college"); await press("#page .rows [data-go=pathway]", "4pathway"); await press("#tour [data-go=search]", "2search"); await press("#page .rows [data-go=pathway]", "4pathway"); }
    await press("#main .card [data-course]", "5course"); await press(".panel .next", "6act"); m = await press(who == "student" ? ".bar .next" : ".panel .next", "7end"); console.log(who, w, "trail at the end:", m.trail);
    await press("#tour [data-go=other]", "8other"); await p.click("#prev"); if (who == "student" && w == 1440) for (const s of ["before", "apprenticeship", "bachelor", "career"]) { await p.click("#tour [data-go=pathway]"); await p.click("[data-stop=" + s + "]"); await p.waitForTimeout(80); await look("4" + s); }
    console.log(who, w, seen.join(" ")); }));
  console.log("problems", bad.length, bad.slice(0, 8)); await b.close(); })();
