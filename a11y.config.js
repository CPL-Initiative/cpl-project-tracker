/* ===========================================================================
   a11y.config.js — WHAT this project ships, for `npm run a11y`
   ---------------------------------------------------------------------------
   The engine (scripts/a11y.js) is project-agnostic and knows nothing about
   COBI. THIS file is the only part another project rewrites: copy the script,
   write your own targets, keep the one command. That split is the whole point
   of the file existing — Sam, 2026-09-04: "use the simplest approach that sets
   us up for continued long term use on all projects."

   Adding a view costs a config entry — or, where an app routes its own views,
   NOTHING. `discover` reads the routes out of the running page, so COBI's next
   tab is measured the day it ships and no one has to remember this file.
   ⚠️ That is deliberate, and it is the reason the sweep can be trusted as a
   sweep: a hand-maintained list of 37 tabs is a list that silently stops being
   37, and the tab it stops at is the new one nobody has audited.

   Per target:
     file            path under `root`, served over http (see the engine header)
     title           what the run prints
     routes          [{hash, name}] — explicit views inside one document
     discover        {selector, attr} — read more routes from the loaded page
     widths          override the default sweep (a 38-route target does not
                     need nine widths to find a broken breakpoint)
     mayHideBelow    selectors ALLOWED to vanish at narrow widths. Everything
                     else a breakpoint hides is REPORTED — that is how "the
                     whole side panel disappears on a phone" stops looking
                     like a design choice.
     targetSizeExempt  a documented WCAG 2.2 SC 2.5.8 exception. Never a skip:
                     the `equivalent` route must exist and clear 24px itself,
                     so deleting it turns the exemption back into a failure.
     seed / keyboard   functions; run in Playwright, not in the page.
   =========================================================================== */
/* The CPL Pathways tour (January 1, 2027): fifteen slides in one page, each at its own address. o.theme "dark"; o.ask, a request the
   database refuses, so its sentence, its link and the words still in the form are measured; o.sierra, Ask Sierra opened from the last slide. */
const TOUR = { file: "library/cpl-pathways-tour/index.html", routes: Array.from({ length: 15 }, (x, i) => ({ hash: String(i + 1), name: "slide " + (i + 1) })),
  // On a narrow window the picture on the first slide and the fifteen marks go; Previous, the count and Next stay.
  mayHideBelow: [".fan", ".dots"] };
const seedTour = (o = {}) => async (page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });   // the parts of a slide fade in, and a word half faded in has a color of its own
  await page.waitForSelector(".cpl-band-mast", { timeout: 20000 });
  if (o.theme) await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), o.theme);
  if (o.ask) {
    await page.evaluate(() => { location.hash = "#15"; window.CPL_TOUR_SEND = () => Promise.reject(new Error("refused")); }); await page.waitForTimeout(100);
    for (const [id, says] of [["college", "Example College"], ["name", "First Person"], ["email", "name@example.org"], ["note", "Our counselors would like to see it."]]) await page.fill("#j-" + id, says);
    await page.focus("#join .fill"); await page.keyboard.press("Enter"); await page.waitForSelector("#j-said a", { timeout: 5000 });   // by keyboard, as a press with the pointer hides every focus ring after it
  }
  if (o.sierra) {
    await page.evaluate(() => { location.hash = "#15"; }); await page.waitForTimeout(100); await page.focus("[data-sierra-open]"); await page.keyboard.press("Enter");
    await page.waitForFunction(() => { const f = document.querySelector(".sbar-frame"); try { return !!(f && f.contentDocument && f.contentDocument.getElementById("s-input")); } catch (e) { return false; } }, null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(200);
  }
};
// The tour by keyboard: the arrows turn it, each title takes the focus, and on a phone no field or button of the request hides under the bar.
async function tourChecks(page) {
  const out = [], say = (name, ok, detail) => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) }), at = () => page.evaluate(() => [location.hash, document.activeElement.id, document.getElementById("count").textContent, scrollY].join(" "));
  await page.setViewportSize({ width: 1280, height: 800 }); await page.evaluate(() => { document.activeElement.blur(); location.hash = "#3"; }); await page.waitForTimeout(150);
  await page.keyboard.press("ArrowRight"); const next = await at(); await page.keyboard.press("ArrowLeft"); const back = await at(); await page.keyboard.press("End"); await page.waitForTimeout(150); const end = await at();
  say("the arrow keys and End turn the slides, and the title takes the focus", next === "#4 h4 4 of 15 0" && back === "#3 h3 3 of 15 0" && /^#15 h15 15 of 15 /.test(end), { next, back, end });
  const hid = [];
  for (const [width, height] of [[390, 700], [320, 568], [1280, 600]]) {
    await page.setViewportSize({ width, height }); await page.evaluate(() => { scrollTo(0, 0); document.getElementById("h15").focus(); });
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      const o = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), b = document.querySelector(".bar").getBoundingClientRect(); return { on: e.id || e.textContent.trim(), under: !e.closest(".bar") && (r.bottom > b.top + 0.5 || r.top < 0) }; });
      if (o.under) hid.push(width + " " + o.on);
    }
  }
  say("no field, link or button of the request stands under the bar when the keyboard reaches it", hid.length === 0, hid);
  return out;
}
// Opens one harvested catalog record in CPL Pathways through its selector.
/* Sierra's conversation view grows from empty, so an unseeded page hides most
   of what we came to measure. The seed switches to the asking view and writes
   ENOUGH turns, in the markup sierra.js writes, to make the page scroll past
   its height: a conversation that does not overflow cannot be tested for
   whether a keyboard reaches its end. One answer carries a table wider than a
   phone, and one a feedback row (Copy, the two ratings), so their targets,
   contrast and rings are measured too. */
async function seedPublicLibrary(page, theme) {
  await page.evaluate((th) => {
    if (th === "dark") document.documentElement.setAttribute("data-theme", "dark");
    const api = window.CPL_PUBLIC_LIBRARY;
    if (!api) return;
    api._state.error = null;
    api._state.rows = [
      { slug: "a", title: "DSP Credit Starting Points", kind: "visual", occasion: "DDS, Aging and LWDA meeting on DSP Training", made_on: "2026-10-20",
        summary: "Where California Community Colleges courses could award credit for the state's Direct Support Professional Training.", topics: ["DSP training"], url: "https://claude.ai/artifact/example",
        for_kind: "agency", for_name: "DDS, Aging and LWDA" },
      { slug: "d", title: "San Bernardino Valley College: CPL Opportunity Analysis", kind: "visual", occasion: "CPL college workgroup meeting, 2026-10-21", made_on: "2026-10-21",
        summary: "San Bernardino Valley College's COCI programs and courses, its MAP exhibits (AP and IB excluded), and the statewide credit recommendations it could adopt.", topics: [], url: "https://example.org/visual",
        for_kind: "college", for_name: "San Bernardino Valley College" },
      { slug: "b", title: "Ironworker Pathway in Motion", kind: "film", occasion: "Cerritos College ironworker pathway", made_on: "2026-10-04",
        summary: "High school to a bachelor's degree, with CPL at each step.", topics: [], url: "https://example.org/film" },
      { slug: "c", title: "Update to the Board of Governors on credit for prior learning across the California Community Colleges", kind: "deck", occasion: "Board of Governors, July 2026", made_on: "2026-07-16",
        summary: "The CPL Initiative's update to the Board.", topics: [], url: "https://example.org/deck" }
    ];
    api.paint();
  }, theme);
}
// The library with the Ask Sierra side bar open (sierra/sidebar.js, Sam 2026-10-24): the
// pieces seeded as above, then the bar opened and her frame loaded.
async function seedPublicLibrarySierra(page, theme) {
  await seedPublicLibrary(page, theme);
  await page.evaluate(() => window.CPL_SIERRA_BAR && window.CPL_SIERRA_BAR.open());
  await page.waitForFunction(() => {
    const f = document.querySelector(".sbar-frame");
    try { return !!(f && f.contentDocument && f.contentDocument.getElementById("s-input")); } catch (e) { return false; }
  }, null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(150);
}
// The public header's one word for its list, Resource Links (the funding page, Sam 2026-10-26; named here from the page): Enter
// opens the list, Tab reaches its first link, Escape shuts it and hands focus back to the word.
async function resourceLinksChecks(page) {
  const st = () => page.evaluate(() => {
    const w = document.querySelector("[data-cplh-links]"), p = w && document.getElementById(w.getAttribute("aria-controls"));
    const r = p && p.getBoundingClientRect();
    return { open: !!p && !p.hidden, expanded: w && w.getAttribute("aria-expanded"), onWord: document.activeElement === w,
      inPanel: !!p && p.contains(document.activeElement), fits: !!r && r.left >= 0 && r.right <= innerWidth + 0.5 };
  });
  const out = [], says = (await page.textContent("[data-cplh-links]")).trim();
  await page.focus("[data-cplh-links]");
  await page.keyboard.press("Enter");
  let s = await st();
  out.push({ name: "Enter on " + says + " opens the list, inside the window", ok: s.open && s.expanded === "true" && s.fits, detail: JSON.stringify(s) });
  await page.keyboard.press("Tab");
  s = await st();
  out.push({ name: "Tab reaches the list's first link", ok: s.inPanel, detail: JSON.stringify(s) });
  await page.keyboard.press("Escape");
  s = await st();
  out.push({ name: "Escape shuts the list and hands focus back to " + says, ok: !s.open && s.onWord && s.expanded === "false", detail: JSON.stringify(s) });
  return out;
}
/* The blue masthead (library/public_band.css, cpl-band-mast), measured from its pixels, since its ground is a light no computed color shows. At five widths:
   room over and under its words, no line where it meets the band under it, every word at 4.5 to 1 on what lies behind it, and a word at rest with no line, border or fill but the gold one
   under the chosen theme. Then the line under the pointer and at keyboard focus, the skip link over the words, and the list that Resource Links opens.
   A page that leaves room under its masthead ({ flat: true }) has a plain blue bar instead of the join; { noSkip: true } is a page that has never had a skip link; { least } is how many
   words a page has at the fewest. The funding page's Simple view switch is a pill: its words are read on its own ground where it has one, and what else it draws is simpleSwitchChecks'. */
async function mastheadChecks(page, { flat, noSkip, least = 5 } = {}) {
  const out = [], say = (name, ok, detail) => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) }), WORDS = ".cpl-band-mast .cplh-in :is(a,button,summary,.cplh-theme>span,.sv-line,#simpleOnOff,[role=status]):not(.cplh-panel *)";
  for (const width of [1440, 1024, 800, 390, 320]) {
    await page.setViewportSize({ width, height: 900 }); await page.mouse.move(width / 2, 890); await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); }); await page.waitForTimeout(150);
    const words = await page.evaluate((q) => Array.from(document.querySelectorAll(q)).filter((e) => e.getClientRects().length).map((e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(), on = e.getAttribute("aria-pressed") === "true";
      const line = c.textDecorationLine + (c.textDecorationLine === "none" ? "" : " " + c.textDecorationColor), gold = getComputedStyle(document.querySelector(".cpl-band-mast")).getPropertyValue("--band-gold").trim();
      const probe = document.createElement("i"); probe.style.color = gold; document.body.appendChild(probe); const want = on ? "underline " + getComputedStyle(probe).color : "none"; probe.remove();
      let own = null; for (let g = e; !own && !g.matches(".cplh-in"); g = g.parentElement) if (/^rgb\(/.test(getComputedStyle(g).backgroundColor)) own = getComputedStyle(g).backgroundColor.match(/[\d.]+/g).map(Number);
      return { says: e.textContent.trim(), ink: c.color.match(/[\d.]+/g).slice(0, 3).map(Number), own, x: r.left, y: r.top, w: r.width, h: r.height, plain: !!e.closest("#simpleBtn") || line === want && parseFloat(c.borderTopWidth) === 0 && parseFloat(c.borderBottomWidth) === 0 && /^rgba\(0, 0, 0, 0\)$/.test(c.backgroundColor), act: /^(A|BUTTON|SUMMARY)$/.test(e.tagName) }; }), WORDS);
    const join = await page.evaluate(() => document.querySelector(".cpl-band-mast").getBoundingClientRect().bottom), reach = await page.evaluate(() => { const b = document.querySelector(".cpl-band-below"); return b && parseFloat(getComputedStyle(b).borderTopWidth); });
    const room = { masthead: join, "the band behind it": reach, over: Math.min(...words.map((w) => w.y)), under: join - Math.max(...words.map((w) => w.y + w.h)) };
    say(width + (flat ? "px: the masthead stands alone" : "px: the band reaches up by the masthead's whole height") + ", and there is room over and under the words", (flat ? reach === null : reach !== null && Math.abs(join - reach) < 0.5) && room.over >= 8 && room.under >= 8, room);
    const bare = await page.addStyleTag({ content: ".cpl-band-mast *,.cpl-band-below *{visibility:hidden!important}.cpl-band-mast .cplh-name::before{visibility:visible!important}" });
    const shot = (await page.screenshot({ clip: { x: 0, y: 0, width, height: Math.ceil(join) + 30 } })).toString("base64"); await bare.evaluate((e) => e.remove());
    const read = await page.evaluate(async ([png, all, at]) => {
      const img = new Image(); img.src = "data:image/png;base64," + png; await img.decode(); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
      const W = img.width, d = g.getImageData(0, 0, W, img.height).data, lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), lum = (r, gr, b) => 0.2126 * lin(r) + 0.7152 * lin(gr) + 0.0722 * lin(b);
      const low = all.map((w) => { const ink = lum(...w.ink), own = w.own && lum(...w.own); let min = 99; if (w.own) min = (Math.max(ink, own) + 0.05) / (Math.min(ink, own) + 0.05); else for (let y = Math.floor(w.y); y < w.y + w.h; y++) for (let x = Math.floor(w.x); x < w.x + w.w; x++) { const i = (y * W + x) * 4, on = lum(d[i], d[i + 1], d[i + 2]); min = Math.min(min, (Math.max(ink, on) + 0.05) / (Math.min(ink, on) + 0.05)); } return { says: w.says, ratio: +min.toFixed(2) }; }).sort((a, b) => a.ratio - b.ratio)[0];
      // How far a row stands from the rows two above and two below it, over the whole width: a line crosses all of it, the seal's drawing only a part.
      const step = (y) => { let sum = 0; for (let x = 0; x < W; x++) { let far = 0; for (let k = 0; k < 3; k++) far = Math.max(far, Math.abs(d[(y * W + x) * 4 + k] - (d[((y - 2) * W + x) * 4 + k] + d[((y + 2) * W + x) * 4 + k]) / 2)); sum += far; } return sum / W; };
      const y = Math.round(at), here = Math.max(...[-2, -1, 0, 1, 2].map((o) => step(y + o))), near = []; for (let o = 4; o < 25; o++) near.push(step(y - o), step(y + o));
      const at0 = [0, 1, 2].map((k) => d[k]), odd = []; for (let i = 0; i < W * (y - 1) * 4; i += 4) if (at0.some((v, k) => Math.abs(d[i + k] - v) > 2)) odd.push(i / 4);
      return { low, here: +here.toFixed(2), near: +Math.max(...near).toFixed(2), blue: at0, odd: odd.length };
    }, [shot, words, join]);
    if (flat) say(width + "px: the masthead is one plain blue from edge to edge", read.odd === 0 && read.blue[2] > read.blue[0] + 60, { blue: read.blue, "pixels of another color": read.odd });
    else say(width + "px: the masthead and the band under it are one blue, with no line between them", read.here <= read.near + 0.5, { join: read.here, "rows near it": read.near });
    say(width + "px: every word in it stands at 4.5 to 1 on what lies behind it", words.length >= least && read.low.ratio >= 4.5, { words: words.length, lowest: read.low });
    const odd = words.filter((w) => !w.plain || (w.act && w.h < 24)).map((w) => w.says); say(width + "px: a word at rest is a word alone, 24px tall, with gold under the chosen theme", odd.length === 0, odd);
  }
  const line = (q) => page.evaluate((q) => getComputedStyle(document.querySelector(q)).textDecorationLine, q), DARK = '.cpl-band-mast :is([data-cplh-theme]:not([aria-pressed="true"]),#pdf-btn)';
  await page.setViewportSize({ width: 1280, height: 900 }); await page.hover(DARK); const over = await line(DARK); await page.mouse.move(640, 890);
  await page.evaluate(() => { document.activeElement.blur(); }); await page.focus(await page.isVisible("#simpleBtn") ? "#simpleBtn" : ".cpl-band-mast .cplh-name"); await page.keyboard.press("Tab"); const ring = await page.evaluate(() => { const c = getComputedStyle(document.activeElement); return [document.activeElement.matches(".cpl-band-mast .cplh-end :is(a,button)"), c.textDecorationLine, c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 2]; });
  say("a word takes a line under the pointer, and a line and a ring at keyboard focus", over === "underline" && ring[0] && ring[1] === "underline" && ring[2], { pointer: over, focus: ring });
  if (!noSkip) await page.focus('body a[href^="#"]'); const skip = noSkip ? [] : await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return [0.1, 0.5, 0.9].map((k) => { const on = document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2); return on === e ? "itself" : on && on.textContent.trim().slice(0, 30); }); });
  if (!noSkip) say("the skip link stands over the masthead's words when the keyboard reaches it", skip.length === 3 && skip.every((x) => x === "itself"), skip);
  return out.concat(await resourceLinksChecks(page));
}
// The funding page with Simple view on for every reader, as the live setting has it.
async function seedSimpleView(page) {
  await page.evaluate(() => { const T = window.CPL_FUNDING_TAB; T._setShared({ participationDeadline: "2099-11-01", simpleViewLive: true }); T.render(); window.CPL_REPAINT(); });
  await page.waitForSelector("#simpleBtn", { state: "visible", timeout: 20000 }); await page.waitForTimeout(400);
}
/* The funding page's Simple view switch in the blue masthead (funding-model/simple_view.js), on and off: between the name and the links, on a line of its own in a narrower window, and beside
   Ask Sierra's open bar. Its edge and its knob stand at 3 to 1, a press moves neither the switch nor the title under it, and the list opens right under Resource Links. */
async function simpleSwitchChecks(page) {
  const out = [], say = (name, ok, detail) => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
  const at = () => page.evaluate(() => {
    const el = (q) => document.querySelector(q), head = el("header.cplh"), btn = el("#simpleBtn"), knob = el("#simpleBtn .sv-knob"), rgb = (v) => v.match(/[\d.]+/g).map(Number), css = (e, k) => getComputedStyle(e)[k];
    const lum = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a, b) => +((Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)).toFixed(1);
    const under = (e) => { for (; e !== head; e = e.parentElement) if (/^rgb\(/.test(css(e, "backgroundColor"))) break; return rgb(css(e, "backgroundColor")).slice(0, 3); }, box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top].map(Math.round).join(); };
    return { on: btn.getAttribute("aria-pressed"), switch: box(btn), title: box(el("#page-title")), edge: ratio(rgb(css(btn, "borderTopColor")).slice(0, 3), under(btn.parentElement)), knob: ratio(rgb(css(knob, "backgroundColor")).slice(0, 3), under(knob.parentElement)),
      masthead: head.getBoundingClientRect().height, band: parseFloat(css(el(".cpl-band-below"), "borderTopWidth")), row: btn.getBoundingClientRect().top < el(".cplh-end").getBoundingClientRect().bottom, side: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  const measure = async (where, row) => {
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); const a = await at(); await page.click("#simpleBtn"); await page.waitForTimeout(300); const b = await at(); await page.click("#simpleBtn"); await page.waitForTimeout(150);
    say(where + ": the switch stands " + (row ? "between the name and the links" : "on a line of its own") + ", and the masthead is as tall as the blue behind it", [a, b].every((s) => s.row === row && Math.abs(s.masthead - s.band) < 0.5 && s.side === 0), [a, b]);
    say(where + ": a press turns it, and moves neither the switch nor the title under it", a.on === "true" && b.on === "false" && a.switch.split(",")[1] === b.switch.split(",")[1] && a.title === b.title, [a, b].map((s) => [s.on, s.switch, s.title]));
    say(where + ": its edge and its knob stand at 3 to 1, on and off", [a, b].every((s) => s.edge >= 3 && s.knob >= 3), [a, b].map((s) => [s.edge, s.knob]));
    await page.click("[data-cplh-links]"); const list = await page.evaluate(() => { const w = document.querySelector("[data-cplh-links]").getBoundingClientRect(), p = document.getElementById("cplh-panel").getBoundingClientRect(); return { below: Math.round(p.top - w.bottom), left: Math.round(p.left), right: Math.round(p.right), page: document.documentElement.clientWidth }; }); await page.click("[data-cplh-links]");
    say(where + ": the list opens right under Resource Links, inside the page", list.below >= 0 && list.below <= 16 && list.left >= 0 && list.right <= list.page, list);
  };
  for (const width of [1440, 1057, 1056, 390, 320]) { await page.setViewportSize({ width, height: 900 }); await measure(width + "px", width > 1056); }
  await page.setViewportSize({ width: 1440, height: 900 }); await page.click(".sbar-chip"); await page.waitForSelector(".sbar-open"); await measure("1440px beside Ask Sierra's bar", false); await page.click(".sbar-close");
  return out;
}
// The Fact Sheet's own menu on the masthead, Print or save: its two words open inside the window, a keyboard reaches them, and
// the masthead stays as tall as the blue behind it is drawn for.
async function factsheetMenuChecks(page) {
  const out = [], WORD = "header.cplh .save-menu > summary", tall = () => page.evaluate(() => document.querySelector("header.cplh").getBoundingClientRect().height);
  for (const width of [1280, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await page.waitForTimeout(150); const shut = await tall(); await page.focus(WORD); await page.keyboard.press("Enter"); await page.waitForTimeout(150);
    const s = await page.evaluate(() => { const m = document.querySelector("header.cplh .save-menu"), r = m.querySelector(".save-menu-list").getBoundingClientRect(); return { open: m.open, left: Math.round(r.left), right: Math.round(r.right), window: innerWidth }; });
    await page.keyboard.press("Tab"); s["Tab reaches"] = await page.evaluate(() => document.activeElement.id); s.grew = await tall() - shut; await page.focus(WORD); await page.keyboard.press("Enter");
    out.push({ name: width + "px: Print or save opens its words inside the window, and the masthead keeps its height", ok: s.open && s.left >= 0 && s.right <= s.window && s["Tab reaches"] === "btn-print" && s.grew === 0, detail: JSON.stringify(s) });
  }
  return out;
}
// A page whose Ask Sierra is the bar's own chip (the funding page since 2026-10-26, Sam: "Add
// the Ask Sierra chip in the lower right corner"): open her as the chip does.
async function seedSierraFromChip(page, theme) {
  if (theme === "dark") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await page.evaluate(() => { const c = document.getElementById("sbar-chip"); if (c) c.click(); });
  await page.waitForFunction(() => {
    const f = document.querySelector(".sbar-frame");
    try { return !!(f && f.contentDocument && f.contentDocument.getElementById("s-input")); } catch (e) { return false; }
  }, null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(150);
}
// What the bar must do for a keyboard: run at 1024px (she covers the page there), then 1440px
// (she sits beside it). The seed has left her open.
async function publicLibrarySierraChecks(page) {
  const out = [];
  const state = () => page.evaluate(() => {
    const bar = document.getElementById("sbar"), chip = document.getElementById("sbar-chip"), f = document.querySelector(".sbar-frame");
    let inFrame = null;
    try { inFrame = f && f.contentDocument.activeElement && f.contentDocument.activeElement.id; } catch (e) { inFrame = "unreachable"; }
    const lab = bar && document.getElementById(bar.getAttribute("aria-labelledby") || "");
    const behind = Array.from(document.body.children).filter((k) => k !== bar && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(k.tagName));
    return {
      open: !!bar && !bar.hidden, name: lab ? lab.textContent.trim() : "", role: bar && bar.getAttribute("role"),
      modal: bar && bar.getAttribute("aria-modal"), active: document.activeElement === f ? "frame" : (document.activeElement === chip ? "chip" : (document.activeElement && document.activeElement.tagName)),
      inFrame: inFrame, inert: behind.filter((k) => k.hasAttribute("inert")).length, behind: behind.length,
      overflowY: getComputedStyle(document.documentElement).overflowY, sx: document.documentElement.scrollWidth, vw: innerWidth,
      barLeft: bar ? Math.round(bar.getBoundingClientRect().left) : null, bodyRight: Math.round(document.body.getBoundingClientRect().right),
    };
  });
  let s = await state();
  out.push({ name: "1024px: a modal dialog named Ask Sierra, focus in her question box",
    ok: s.open && s.role === "dialog" && s.name === "Ask Sierra" && s.modal === "true" && s.active === "frame" && s.inFrame === "s-input",
    detail: `open=${s.open}, name="${s.name}", aria-modal=${s.modal}, focus on ${s.active}/${s.inFrame}` });
  out.push({ name: "1024px: the page behind is inert and does not scroll",
    ok: s.inert === s.behind && s.behind > 0 && s.overflowY === "hidden", detail: `${s.inert} of ${s.behind} inert; html overflow-y=${s.overflowY}` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  s = await state();
  out.push({ name: "Escape in her frame shuts the bar and hands focus to the chip",
    ok: !s.open && s.active === "chip" && s.inert === 0 && s.overflowY !== "hidden", detail: `open=${s.open}, focus on ${s.active}, ${s.inert} inert` });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  s = await state();
  out.push({ name: "Enter on the chip opens her again, focus back in her question box",
    ok: s.open && s.inFrame === "s-input", detail: `open=${s.open}, focus in frame on ${s.inFrame}` });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(200);
  s = await state();
  out.push({ name: "1440px: beside the page, which stays in use and does not scroll sideways",
    ok: s.open && s.modal === "false" && s.inert === 0 && s.barLeft === 1020 && s.bodyRight <= 1020 && s.sx <= s.vw,
    detail: `aria-modal=${s.modal}, ${s.inert} inert, bar left=${s.barLeft}, body right=${s.bodyRight}, scrollWidth=${s.sx}/${s.vw}` });
  // The reader sets the width (Sam, 2026-10-24: "Make the sidebar resizable horizontally"):
  // the edge takes the keyboard, a drag across her frame still reaches it, and the words work.
  await page.focus(".sbar-grip");
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(100);
  s = await state();
  out.push({ name: "1440px: the bar's edge takes focus, and ArrowLeft widens her by 40px, the page narrowing beside her",
    ok: s.barLeft === 980 && s.bodyRight <= 980 && s.sx <= s.vw, detail: `bar left=${s.barLeft}, body right=${s.bodyRight}` });
  await page.keyboard.press("End");
  await page.waitForTimeout(100);
  const box = await page.locator(".sbar-grip").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(800, box.y + 220, { steps: 6 });
  await page.mouse.move(1000, box.y + 240, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(150);
  s = await state();
  out.push({ name: "1440px: End takes her to 840px; a drag of the edge across her frame sets her width from the pointer",
    ok: box && Math.abs(box.x + box.width / 2 - 600) <= 2 && Math.abs(s.barLeft - 1000) <= 2,
    detail: `edge after End at ${box ? Math.round(box.x + box.width / 2) : "?"}, bar left after the drag=${s.barLeft}` });
  await page.getByRole("button", { name: "Wider" }).click();
  await page.waitForTimeout(100);
  s = await state();
  const saved = await page.evaluate(() => { try { return localStorage.getItem("cpl_sierra_bar_w"); } catch (e) { return null; } });
  out.push({ name: "1440px: the word Wider widens her too, and the width is remembered",
    ok: Math.abs(s.barLeft - 960) <= 2 && saved === String(1440 - s.barLeft), detail: `bar left=${s.barLeft}, saved=${saved}` });
  await page.evaluate(() => { try { localStorage.removeItem("cpl_sierra_bar_w"); } catch (e) {} window.CPL_SIERRA_BAR.setWidth(420); });
  return out;
}
async function seedSierraFirstAsk(page, theme) {
  await page.evaluate((th) => {
    if (th === "dark") document.documentElement.setAttribute("data-theme", "dark");
    document.getElementById("s-input").value = "What is one step I can take to create CPL for the ELL IET grantees?";
    document.getElementById("s-send").click();
  }, theme);
  await page.waitForTimeout(150);
}
async function seedSierraConversation(page, theme) {
  await page.evaluate((th) => {
    if (th === "dark") document.documentElement.setAttribute("data-theme", "dark");
    const api = window.CPL_SIERRA_PAGE;
    if (api && api.setView) api.setView("asking");
    const log = document.getElementById("s-log");
    if (!log) return;
    const table = '<table><thead><tr><th>Credential</th><th>Course</th>' +
      '<th>Units</th><th>College</th><th>C-ID</th></tr></thead><tbody>' +
      '<tr><td>FIW Orientation</td><td>WELD 100 Introduction to Welding Technology</td>' +
      '<td>3.0</td><td>Cerritos College</td><td>&mdash;</td></tr>' +
      '<tr><td>Post Tensioning 3</td><td>WELD 244 D1.1 Code Clinic</td>' +
      '<td>2.0</td><td>Santa Ana College</td><td>&mdash;</td></tr></tbody></table>';
    const fb = '<div class="s-fb"><button type="button" class="s-fb-copy" aria-label="Copy this answer to the clipboard">Copy</button>' +
      '<span>Rate this answer:</span>' +
      '<button type="button" class="s-fb-btn" aria-label="This answer was helpful">Helpful</button>' +
      '<button type="button" class="s-fb-btn" aria-label="This answer was not helpful">Not helpful</button>' +
      '<div class="s-fb-note" hidden></div></div>';
    for (let i = 0; i < 6; i++) {
      const you = document.createElement("div");
      you.className = "s-msg s-user";
      you.innerHTML = '<div class="s-bubble">Seeded question ' + (i + 1) +
        ': I have a journey worker license as an Iron and Steel worker. What CPL can I get here?</div>' +
        (i ? '' : '<p class="s-from">From the open page: Welding (Certificate) at Cerritos College</p>');
      log.appendChild(you);
      const her = document.createElement("div");
      her.className = "s-msg s-bot";
      her.innerHTML = '<div class="s-who"><span class="s-mark" aria-hidden="true">' +
        ((api && api.SIERRA_MARK) || '') + '</span>Sierra</div>' +
        '<div class="s-bubble"><p>Seeded answer ' + (i + 1) + ' for layout measurement, long ' +
        'enough to wrap on a narrow viewport and push the page past its own height. ' +
        'Ask the <a href="#s-main">CPL coordinator</a> at the college you plan to attend.</p>' +
        (i === 0 ? table : "") + '</div>';
      log.appendChild(her);
      if (i === 0) log.insertAdjacentHTML("beforeend", fb);
    }
    if (api && api.syncScrollRegions) api.syncScrollRegions();
  }, theme);
}
async function sierraArrivingChecks(page) {
  return [await page.evaluate(() => {
    const aud = document.getElementById("s-audience") || document.getElementById("s-aud-line");
    return {
      name: "she asks no one who they are (Sheet 136 card 2): the page has no audience picker",
      ok: !aud,
      detail: aud ? "found #" + aud.id : "none",
    };
  }), await page.evaluate(() => {
    const form = document.getElementById("s-form");
    return {
      name: "arriving, the question bar rides the painting",
      ok: document.body.getAttribute("data-view") === "arriving" && !!form.closest("#s-frame"),
      detail: "view=" + document.body.getAttribute("data-view") + ", bar in " + (form.parentNode.id || "?"),
    };
  })];
}
async function sierraAskingChecks(page) {
  const out = [];
  /* The page scrolls, not the log (the redesign's centered column). If a
     future change makes the log a scroller of its own again, it must be
     focusable while it overflows (WCAG 2.1.1) — the guard the earlier
     "filled log is focusable" check carried. */
  out.push(await page.evaluate(() => {
    const log = document.getElementById("s-log");
    const logScrolls = log.scrollHeight > log.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(log).overflowY);
    const docScrolls = document.scrollingElement.scrollHeight > window.innerHeight + 1;
    return {
      name: "a filled conversation scrolls with the page (or, if the log scrolls itself, it is focusable)",
      ok: logScrolls ? log.getAttribute("tabindex") === "0" : docScrolls,
      detail: "log scrolls=" + logScrolls + ", page scrolls=" + docScrolls,
    };
  }));
  await page.evaluate(() => {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.keyboard.press("End");
  await page.waitForTimeout(300);
  out.push(await page.evaluate(() => ({
    name: "End reaches the latest answer",
    ok: window.scrollY > 0,
    detail: "scrollY after End = " + Math.round(window.scrollY),
  })));
  out.push(await page.evaluate(() => {
    window.scrollTo(0, 0);
    const b = document.getElementById("s-dock").getBoundingClientRect();
    return {
      name: "the docked bar stays on screen while reading",
      ok: b.top >= 0 && b.bottom <= window.innerHeight + 1,
      detail: "dock top=" + Math.round(b.top) + ", bottom=" + Math.round(b.bottom) + ", viewport=" + window.innerHeight,
    };
  }));
  out.push(await page.evaluate(() => {
    const h1 = document.querySelector("h1");
    return {
      name: "the page keeps its h1 while reading (clipped, never display:none)",
      ok: !!h1 && getComputedStyle(h1.parentNode).display !== "none" && getComputedStyle(h1).display !== "none",
      detail: h1 ? '"' + (h1.innerText || h1.textContent) + '"' : "no h1",
    };
  }));
  return out;
}
/* First Light greets the day 650 ms after a page loads and lies over it, so a word on a photo behind it was scored against the
   greeting's own pixels: College Collections' and CPL Pathways' titles both read 1:1 (2026-12-27). This marks the day greeted
   and closes the greeting if it is up. The greeting has its own two targets, first-light-greeting and its dark twin. */
async function closeGreeting(page) {
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
}
/* COBI on its front (cobi_front.js): the theme, then the panel named, by the word that opens it (the words across the
   header, or the bar at the foot of a phone), or the controls by the range that are named. A page that opens on any other
   front stops the run. */
// Presses each named word in turn, the first one a reader can see (COBI's Resource Links and its window).
async function pressWords(page, words) {
  for (const w of words) {
    await page.evaluate((t) => { const b = Array.from(document.querySelectorAll("button, a")).find((x) => x.textContent.trim() === t && x.offsetParent); if (!b) throw new Error("no word: " + t); b.click(); }, w);
    await page.waitForTimeout(900);
  }
}

/* The window behind What is CPL? (resource_links.js), measured from its pixels, since a browser puts a ground of its own behind a
   frame whose light or dark differs from its page's and no computed color shows it. The Fact Sheet's section stands on the
   window's own ground, its words read on it, and the page behind is darker than it was. Then each way out: Escape, Escape from
   inside the section, and Close, with the focus on the word `back` names for each. The page arrives with the window open. */
async function cplWindowChecks(page, back) {
  const out = [], say = (name, ok, detail) => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
  const means = async (boxes) => {   // the mean color of each box, off a picture of the page
    const shot = (await page.screenshot()).toString("base64");
    return page.evaluate(async ([png, all]) => {
      const img = new Image(); img.src = "data:image/png;base64," + png; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d"), k = img.width / innerWidth; g.drawImage(img, 0, 0);
      return all.map((b) => { const d = g.getImageData(b.x * k, b.y * k, Math.max(1, b.w * k), Math.max(1, b.h * k)).data, t = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) t[i % 4] += d[i]; return t.map((v) => v / (d.length / 4)); });
    }, [shot, boxes]);
  };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  await page.waitForFunction(() => { const f = document.querySelector("dialog.cpllk[open] iframe"), d = f && f.contentDocument; return d && d.readyState === "complete" && d.getElementById("what-is-cpl") && parseFloat(f.style.height) > 60; }, null, { timeout: 15000 });
  const at = await page.evaluate(() => {
    const D = document.querySelector("dialog.cpllk"), f = D.querySelector("iframe"), d = f.contentDocument, r = f.getBoundingClientRect(), w = D.getBoundingClientRect(), rgb = (v) => v.match(/[\d.]+/g).map(Number);
    const words = Array.from(d.querySelectorAll("#what-is-cpl *")).filter((n) => n.getClientRects().length && Array.from(n.childNodes).some((x) => x.nodeType === 3 && x.data.trim())).map((n) => {
      let g = n, on = null; for (; g && g.nodeType === 1 && !on; g = g.parentNode) { const c = rgb(d.defaultView.getComputedStyle(g).backgroundColor); if (c.length < 4 || c[3] === 1) on = c.slice(0, 3); }
      return { says: n.textContent.trim().slice(0, 24), ink: rgb(d.defaultView.getComputedStyle(n).color).slice(0, 3), on };
    });
    return { words, ground: { x: r.left + 1, y: r.top + 3, w: 6, h: 6 }, window: { x: r.left - 14, y: r.top + 3, w: 6, h: 6 }, page: { x: 0, y: 0, w: Math.max(1, Math.floor(w.left) - 6), h: innerHeight } };
  });
  const [ground, own, dim] = await means([at.ground, at.window, at.page]);
  say("the Fact Sheet's section stands on the window's own ground", ground.every((v, i) => Math.abs(v - own[i]) < 3), { section: ground.map(Math.round), window: own.map(Math.round) });
  const worst = at.words.map((w) => [ratio(w.ink, w.on || ground), w.says]).sort((a, b) => a[0] - b[0])[0];
  say("its words read there", at.words.length > 15 && worst[0] >= 4.5, { words: at.words.length, lowest: worst });
  const focus = () => page.evaluate(() => { const a = document.activeElement; return { open: document.querySelector("dialog.cpllk").open, word: a && a !== document.body && a.getClientRects().length ? a.textContent.trim() : null }; });
  const ways = [["Escape", () => page.keyboard.press("Escape")],
    ["Escape from inside the section", async () => { await page.evaluate(() => document.querySelector("dialog.cpllk iframe").contentDocument.querySelector("#what-is-cpl a[href]").focus()); await page.keyboard.press("Escape"); }],
    ["Close", () => page.click("[data-cpllk-close]")]];
  const again = async () => {   // shut whatever the way before left open, then ask again, through the list where it has shut
    const listed = await page.evaluate(() => { const D = document.querySelector("dialog.cpllk"); if (D.open) D.close(); return Array.from(document.querySelectorAll("button")).some((b) => b.textContent.trim() === "What is CPL?" && b.offsetParent); });
    await pressWords(page, listed ? ["What is CPL?"] : ["Resource Links", "What is CPL?"]);
  };
  for (let i = 0; i < ways.length; i++) {
    if (i) await again();
    await ways[i][1](); await page.waitForTimeout(150);
    const f = await focus();
    say(ways[i][0] + " closes the window, and the focus is on a word the reader can see", !f.open && f.word === back[i], f);
  }
  await page.evaluate(() => { const D = document.querySelector("dialog.cpllk"); if (D.open) D.close(); });
  const [bare] = await means([at.page]);
  say("the page behind the window is darker than it was", lum(dim) < lum(bare), { behind: dim.map(Math.round), alone: bare.map(Math.round) });
  return out;
}

async function seedFront(page, theme, panel, look) {
  if (panel === "week") { await frontWeek(page); await page.reload({ waitUntil: "load" }); }   /* a quiet week has no word that opens it */
  await closeGreeting(page);
  await page.waitForSelector("html.cfr-ready .cfr-range svg path", { state: "attached", timeout: 15000 }).catch(() => {});
  await page.evaluate(([th, k]) => {
    if (th) window.CPL_THEME.set(th);
    const seen = (q) => Array.from(document.querySelectorAll(`[data-cfr-open="${q}"]`)).find((b) => b.offsetParent);
    let word = k && seen(k);
    if (k && !word) { const views = seen("all"); if (views) { views.click(); word = seen(k); } }   /* on a phone the site stands first under Views */
    if (word) word.click();
    /* this week's sentence stays while it is measured, as it does under a reader's pointer */
    const week = document.querySelector(".cfr-week");
    if (week) week.dispatchEvent(new Event("pointerenter"));
  }, [theme || "", panel || ""]);
  for (const k of look || []) await frontLook(page, k);
  await page.waitForTimeout(400);
  const stands = await page.evaluate(() => ({ front: document.documentElement.classList.contains("cfr-ready"), open: Array.from(document.querySelectorAll(".cfr-panel:not([hidden])")).map((n) => n.id).join() }));
  if (!stands.front || (panel && stands.open !== "cfr-panel-" + (panel === "all" ? "views" : panel))) throw new Error("the front is not standing as this target means it to: " + JSON.stringify(stands));
}
/* This week in the colleges with the longest sentences its file can hold: the file itself changes every day. */
const frontWeek = (page) => { const { WEEK, FILE } = require("./tests/cobi_front_contrast.js"); return page.route(FILE, (r) => r.fulfill({ json: WEEK })); };
/* One of the controls by the range, pressed unless it is already on, and the seven tenths of a second the range takes to turn. */
async function frontLook(page, k) {
  const turned = await page.evaluate((q) => { const b = document.querySelector(`[data-cfr-how="${q}"]`), on = b.getAttribute("aria-pressed") === "true"; if (!on) b.click(); return !on; }, k);
  if (turned) await page.waitForTimeout(1000);
}
/* COBI on the front before it, at ?front=old. It goes when that front does. */
async function seedOldFront(page) {
  await closeGreeting(page);
  const stands = await page.evaluate(() => ({ off: !document.documentElement.classList.contains("cfr-on"), header: !!document.querySelector(".header .cobi-utility .cobi-ident-btn"), menu: !!document.querySelector(".cpl-sidebar nav.cpl-tabs"), cards: !!document.querySelector("#kpiSectionWrapper .kpi-card") }));
  if (!Object.values(stands).every(Boolean)) throw new Error("the old front is not standing as this target means it to: " + JSON.stringify(stands));
}
/* What the front leaves out below 900px, each still one press away: the header's words are the bar at the foot, and the views
   beside an open one are under Views. What is hidden at every width, or above 900px alone, is named too, with the scripts and
   styles, so that none of it crowds a real loss out of the six the check lists. Every target that opens COBI takes these, at
   the foot of this file; the cobi-front targets measure what stands in their place. */
const FRONT_HIDES = ["script", "style", ".cobi-orgswitch", ".cfr-panel .cfr-site", ".cfr-dock", ".cfr-menu", ".cfr-menu *", ".cfr-bar > .cfr-w", ".cfr-shelf", ".cfr-shelf *", ".cfr-lg", ".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"];
/* What the front must do for a keyboard, then the first moments of a visit (tests/cobi_front_still.js), then the words over
   its sky (tests/cobi_front_contrast.js), which is why this target takes longer than most: twenty-nine states, each opened and
   measured from its own pixels. */
async function cobiFrontChecks(page) {
  const out = [], say = (name, ok, detail) => out.push({ name, ok, detail: JSON.stringify(detail) });
  /* opened again, with the day greeted: a greeting that has just been shut leaves the Tab key at the foot of the page */
  await frontWeek(page);
  await page.reload({ waitUntil: "load" });
  await seedFront(page, "light");
  const at = (q) => page.evaluate((sel) => { const n = document.activeElement, r = n.getBoundingClientRect(); return { on: !!sel && n.matches(sel), is: (n.id ? "#" + n.id : n.className || n.tagName) + "", says: n.textContent.trim().slice(0, 40), seen: r.width > 1 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; }, q || "");
  await page.keyboard.press("Tab");
  let s = await at(".cfr-skip");
  say("the first Tab reaches Skip to the page, in sight", s.on && s.seen, s);
  await page.keyboard.press("Enter");
  s = await at("main.cpl-main");
  say("Enter on it moves to the view", s.on, s);

  const word = '.cfr-menu [data-cfr-open="reference"]', open = () => page.evaluate(() => { const p = document.querySelector("#cfr-panel-views"), r = p.getBoundingClientRect(); return { open: !p.hidden, fits: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1, sideways: document.documentElement.scrollWidth - innerWidth }; });
  await page.focus(word);
  await page.keyboard.press("Enter");
  s = Object.assign(await at("#cfr-panel-views h2"), await open());
  say("Enter on a word of the menu opens its views inside the window, and focus is on their heading", s.on && s.open && s.fits && s.sideways <= 0, s);
  await page.keyboard.press("Tab");
  s = await at("#cfr-panel-views li a");
  say("Tab reaches the first view", s.on && s.seen, s);
  await page.keyboard.press("Escape");
  s = Object.assign(await at(word), await open());
  say("Escape shuts it and hands focus back to the word", s.on && !s.open, s);

  await page.focus(".cfr-range");
  for (const k of ["End", "Home", "ArrowRight", "ArrowRight"]) await page.keyboard.press(k);
  s = await page.evaluate(() => { const r = document.querySelector(".cfr-range"), t = document.querySelector(".cfr-tip"), b = t.getBoundingClientRect(); return { now: r.getAttribute("aria-valuenow"), says: r.getAttribute("aria-valuetext"), up: !t.hidden, fits: b.left >= 0 && b.right <= innerWidth && b.top >= 0 }; });
  say("the arrow keys walk the ridges, and the college's figures stand inside the window", s.now === "3" && s.up && s.fits && /Skyline of /.test(s.says), s);

  await page.focus(".cfr-yr .cfr-w");
  const stops = await page.evaluate(() => Array.from(document.querySelectorAll(".cfr-week .cfr-now .cfr-w,.cfr-week .cfr-turns .cfr-w"), (n) => n.textContent)), met = [];
  for (const says of stops) { await page.keyboard.press("Tab"); s = await at(".cfr-week .cfr-w"); met.push(s.on && s.seen && s.says === says); }
  say("Tab goes on through this week in the colleges: the three its sentence names, Next, Pause and See all, and no other sentence's", stops.length === 6 && met.every(Boolean), { stops, met });
  await page.keyboard.press("Enter");
  s = Object.assign(await at("#cfr-panel-week h2"), await page.evaluate(() => { const p = document.querySelector("#cfr-panel-week"), r = p.getBoundingClientRect(); return { open: !p.hidden, lines: p.querySelectorAll("li").length, fits: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 }; }));
  await page.keyboard.press("Escape");
  s = Object.assign(s, { back: (await at('.cfr-turns [data-cfr-open="week"]')).on });
  say("Enter on See all opens every line of the week inside the window, and Escape comes back to the word", s.on && s.open && s.fits && s.lines === 5 && s.back, s);

  const walked = [];
  for (const k of ["names", "mountains", "bars"]) { await page.keyboard.press("Tab"); s = await at(`[data-cfr-how="${k}"]`); walked.push(s.on && s.seen); }
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1000);
  await page.keyboard.press("Tab");
  s = await at(".cfr-range");
  await page.keyboard.press("Home");
  s = Object.assign(s, { walked }, await page.evaluate(() => { const r = document.querySelector(".cfr-range"), b = document.querySelector(".cfr-tip").getBoundingClientRect(); return { is: r.getAttribute("aria-label"), says: r.getAttribute("aria-valuetext"), pressed: document.querySelector('[data-cfr-how="bars"]').getAttribute("aria-pressed"), fits: b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.top >= 0 }; }));
  say("Tab reaches College names, Mountains and Bars; Enter lays out the bars, and the arrow keys walk them by district", walked.every(Boolean) && s.on && s.pressed === "true" && s.is === "Colleges, by district" && s.fits && / District$/.test(s.says), s);

  await page.focus('.cfr-bar [data-cfr-open="me"]');
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  s = await page.evaluate(() => { const p = document.querySelector("#cfr-panel-me"); return { open: !p.hidden, here: [".cobi-ident-btn", ".cobi-theme select", "#cobiAboutBtn", "#refreshBtn"].filter((q) => { const n = p.querySelector(q); return n && n.getBoundingClientRect().height >= 24; }).length }; });
  say("the account holds the sign-in, the theme, About and the refresh, each tall enough to press", s.open && s.here === 4, s);
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.focus('.cfr-dock [data-cfr-open="all"]');
  await page.keyboard.press("Enter");
  s = await open();
  await page.keyboard.press("Escape");
  s = Object.assign(await at('.cfr-dock [data-cfr-open="all"]'), { fits: s.fits, sideways: s.sideways });
  say("on a phone the bar at the foot opens every view, and Escape comes back to it", s.on && s.fits && s.sideways <= 0, s);
  return out.concat(await cobiFrontNames(page), await cobiFrontWeek(page), await cobiFrontCards(page), await require("./tests/cobi_front_still.js")(page), await require("./tests/cobi_front_contrast.js")(page));
}
/* College Collections under COBI's one row, as a browser draws it, with counts as long as the cards are sized for. At three widths the
   rest of COBI's header is gone, the band runs from the top of the window with the row on it, and each card's count and title are one
   line in one size; on a phone a title may stand beneath its count and is never cut. The words on the row, the band and the card in use
   are read against the page's own pixels, since the light behind them is a picture to every other measure. Then a press on the view the
   visit came from, which brings the whole header back, and a college's panel, which the view makes room for. */
async function seedCollectionsRow(page, theme, panel) {   /* past the team phrase, where a card has its count beside its title */
  await page.evaluate(() => { try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) {} window.dispatchEvent(new Event("cpl-team-pass-unlocked")); });
  await page.evaluate(() => { if (location.hash !== "#commons/lists/subjects") location.hash = "commons/lists/subjects"; });
  await page.waitForSelector("#commons-root .ccol-tab .ccol-pill", { state: "attached", timeout: 60000 });
  await seedFront(page, theme, panel);
}
async function collectionsRowChecks(page, theme) {
  const out = [], say = (name, ok, detail) => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
  const go = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(900); };
  await page.reload({ waitUntil: "load" });   /* the day greeted, so the Tab key starts at the top */
  await seedCollectionsRow(page, theme);
  /* COBI's display serif comes from another site, which this run does not reach; without it a narrower face would stand in and no pair
     would ever break. Sierra keeps the same face in the repository. */
  await page.addStyleTag({ content: "@font-face{font-family:'Playfair Display';font-weight:600;src:url(sierra/fonts/playfair-display-latin-600-normal.woff2)}" });
  const serif = await page.evaluate(() => document.fonts.load("20px 'Playfair Display'").then((f) => f.map((x) => x.family + " " + x.weight + " " + x.status), String));
  say("the cards are measured in COBI's own display serif", /^"?Playfair Display"? 600 loaded$/.test(String(serif)), serif);
  await go("exhibits");
  await go("commons/lists/subjects");
  for (const width of [1900, 1440, 1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(400);
    const s = await page.evaluate(() => {
      const LONG = { training_agencies: "175", agency_issuers: "8,888" }, cards = Array.from(document.querySelectorAll("#commons-root .ccol-tab"));
      cards.forEach((b) => { b.querySelector(".ccol-pill").textContent = LONG[b.id.replace("ccol-tab-", "")] || "88,888"; });
      window.scrollTo(0, 0);
      const box = (q) => document.querySelector(q).getBoundingClientRect(), lines = (n) => { const g = document.createRange(); g.selectNodeContents(n); return new Set(Array.from(g.getClientRects()).filter((r) => r.width > 1).map((r) => Math.round(r.top))).size; };
      const row = box(".cfr-over"), band = box(".ccol-head"), title = box(".ccol-head h2"), parts = cards.flatMap((b) => Array.from(b.children, (n) => getComputedStyle(n)));
      return { cards: cards.length, pairs: cards.filter((b) => /^[\d,]+ [A-Z][A-Za-z ]+$/.test(b.textContent) && b.children.length === 2).length, rest: [".cfr-sky", ".cfr-bar", ".cfr-menu", ".cfr-shelf", ".cfr-lead", ".cfr-range"].filter((q) => box(q).height > 0), way: Array.from(document.querySelectorAll(".cfr-over nav li"), (n) => n.textContent.trim()).join(" / "),
        joined: row.top === 0 && row.height >= 48 && Math.abs(band.top) < 1 && band.left < 1 && band.right > document.documentElement.clientWidth - 1 && title.top >= row.bottom - 1,
        broken: cards.filter((b) => lines(b) > 1).map((b) => b.textContent), cut: cards.filter((b) => Array.from(b.children).some((n) => lines(n) > 1) || b.scrollWidth > b.parentNode.clientWidth).map((b) => b.textContent),
        size: ((all) => [Math.min(...all), Math.max(...all)])(parts.map((c) => parseFloat(c.fontSize))), faces: Array.from(new Set(parts.map((c) => c.fontFamily.split(",")[0]))), sideways: document.documentElement.scrollWidth - innerWidth };
    });
    say(`at ${width}px one row stands for COBI's header, on the band, and names where the visit began`, !s.rest.length && s.joined && s.way === "COBI / Exhibits / College Collections" && s.sideways <= 0, s);
    say(`at ${width}px each card's count and title are ${width > 560 ? "one line" : "whole"}, all in one size`, s.pairs > 9 && s.pairs === s.cards && !s.cut.length && s.size[1] - s.size[0] < 0.1 && s.faces.length === 1 && (width <= 560 || !s.broken.length), s);
    const words = await page.evaluate(() => Array.from(document.querySelectorAll(".cfr-over nav a,.cfr-over [aria-current],.cfr-over>.cfr-w,.ccol-head h2,.ccol-intro,.ccol-head-acts .ccol-word,.ccol-lc:has(>[aria-current=true]) :is(.ccol-pill,.ccol-name)")).flatMap((n) => {
      const g = document.createRange(), c = getComputedStyle(n); g.selectNodeContents(n);
      return Array.from(g.getClientRects()).filter((r) => r.width > 4 && r.height > 4 && r.bottom < innerHeight).map((r) => ({ says: n.textContent.trim().slice(0, 30), x: r.x, y: r.y, w: r.width, h: r.height, color: c.color, need: parseFloat(c.fontSize) >= 24 ? 3 : 4.5 }));
    }));
    const clear = await page.addStyleTag({ content: ".cfr-over *,.cfr-over li::before,.ccol-head *,.ccol-lc *{color:transparent!important;text-decoration-color:transparent!important}" });
    await page.waitForTimeout(150);
    const read = await require("./tests/cobi_front_contrast.js").behind(page, words), low = read.filter((r) => !(r.got >= r.need)), least = read.reduce((a, b) => (b.got / b.need < a.got / a.need ? b : a));
    await clear.evaluate((n) => n.remove());
    const is = await page.evaluate(() => window.CPL_THEME.effective()), card = read.slice(-2).map((r) => r.says + " " + r.got.toFixed(2));
    say(`at ${width}px, ${theme}, every word on the row, the band and the card in use reads on what is behind it`, is === theme && read.length > 9 && !low.length, { is, measured: read.length, closest: least, card, under: low });
  }

  await page.setViewportSize({ width: 1024, height: 900 });
  await page.evaluate(() => document.activeElement.blur());
  const walked = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press("Tab"); walked.push(await page.evaluate(() => { const n = document.activeElement, r = n.getBoundingClientRect(); return n.textContent.trim() + (r.width > 1 && r.height >= 24 && r.top >= 0 ? "" : ", out of sight or under 24px"); })); }
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  const back = await page.evaluate(() => ({ at: location.hash, header: [".cfr-bar", ".cfr-menu", ".cfr-over"].map((q) => document.querySelector(q).getBoundingClientRect().height > 0), on: document.activeElement.className }));
  say("Tab reaches Skip to the page, COBI and Exhibits; Enter opens Exhibits with COBI's whole header and the keyboard on the view", walked.join() === "Skip to the page,COBI,Exhibits" && back.at === "#exhibits" && back.header.join() === "true,true,false" && /cpl-main/.test(back.on), { walked, back });

  await page.setViewportSize({ width: 1440, height: 900 });
  await seedCommonsDataOpen(page, theme, "panel");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  const stands = await page.evaluate(() => { const [row, band, bar, panel] = [".cfr-over", ".ccol-head", "#cmf-cview", "#cdd-panel"].map((q) => document.querySelector(q).getBoundingClientRect()); return { row: row.bottom, band: [band.left, band.right], bar: [bar.left, bar.right], panel: [panel.left, panel.top], sideways: document.documentElement.scrollWidth - innerWidth }; });
  say("a college's panel opens under the row and beside the band and the bottom bar, over neither", Math.abs(stands.panel[1] - stands.row) < 1 && stands.band[0] < 1 && Math.abs(stands.band[1] - stands.panel[0]) < 1 && stands.bar[0] > 0 && stands.bar[1] <= stands.panel[0] && stands.sideways <= 0, stands);
  return out;
}
/* Every college's name where it stands, on the mountains and under the bars: all of them there, ten pixels or a phone's
   eleven, none on the rock, on its neighbor, on the words above or out of the band, and the page itself never wider than the
   window. The bars stand on one line, inside the band and under those words. Then the plain mountains: no peak and no larger
   name on the words above it. */
async function cobiFrontNames(page) {
  const out = [];
  for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 600], [1024, 800], [390, 844], [320, 700]]) for (const k of ["mountains", "bars"]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    await frontLook(page, "names");
    await frontLook(page, k);
    const s = await page.evaluate(() => {
      const range = document.querySelector(".cfr-range"), svg = range.querySelector("svg"), into = svg.getScreenCTM().inverse(), rock = [...range.querySelectorAll('.cfr-ridge>path[fill*="cfr-m"],.cfr-ridge>rect')], box = range.getBoundingClientRect();
      const names = [...range.querySelectorAll(".cfr-name")].map((n) => ({ says: n.textContent, r: n.getBoundingClientRect() })).sort((a, b) => a.r.left - b.r.left), words = [...document.querySelectorAll(".cfr-fig,.cfr-per,.cfr-yr .cfr-w,.cfr-how .cfr-w")].map((n) => n.getBoundingClientRect());
      const bars = document.documentElement.dataset.cfrLook.includes("bars") ? rock.map((n) => n.getBoundingClientRect()).filter((r) => r.height > 0) : [], whole = svg.getBoundingClientRect(), lowest = Math.max(...words.map((w) => w.bottom));
      const meet = (a, b) => a.left < b.right - 0.1 && b.left < a.right - 0.1 && a.top < b.bottom && b.top < a.bottom, says = (f) => names.filter(f).map((n) => n.says).slice(0, 5);
      const onRock = (r) => [r.top + 1, (r.top + r.bottom) / 2, r.bottom - 1].some((y) => [r.left + 1, (r.left + r.right) / 2, r.right - 1].some((x) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(into); return rock.some((f) => f.isPointInFill(q)); }));
      return { names: new Set(names.map((n) => n.says)).size, letters: [...new Set([...range.querySelectorAll(".cfr-name")].map((n) => getComputedStyle(n).fontSize))].join(), bars: bars.length, feet: new Set(bars.map((r) => r.bottom.toFixed(1))).size, strays: bars.filter((r) => r.left < whole.left || r.right > whole.right || r.top < lowest || r.bottom > box.bottom).length, rock: says((n) => onRock(n.r)), neighbor: says((n, i) => i && meet(n.r, names[i - 1].r)), words: says((n) => words.some((w) => meet(n.r, w))), out: says((n) => n.r.top < box.top || n.r.bottom > box.bottom), sideways: document.documentElement.scrollWidth - innerWidth };
    });
    out.push({ name: `every college's name stands clear, on the ${k} at ${width} by ${height}`, ok: s.names === 115 && s.letters === (width > 900 ? "10px" : "11px") && (k === "bars" ? s.bars > 200 && s.feet === 1 : !s.bars) && !s.strays && !s.rock.length && !s.neighbor.length && !s.words.length && !s.out.length && s.sideways <= 0, detail: JSON.stringify(s) });
  }
  await frontLook(page, "mountains");
  await page.evaluate(() => { const b = document.querySelector('[data-cfr-how="names"]'); if (b.getAttribute("aria-pressed") === "true") b.click(); });
  await page.waitForTimeout(1000);
  for (const [width, height] of [[1440, 900], [1280, 600], [390, 844], [320, 700]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    const s = await page.evaluate(() => {
      const g = document.createRange(), words = [...document.querySelectorAll(".cfr-to,.cfr-per,.cfr-yr .cfr-w,.cfr-how .cfr-w")].map((n) => { g.selectNodeContents(n); return { says: n.textContent.trim(), r: g.getBoundingClientRect() }; }), hit = [];
      const things = [...document.querySelectorAll(".cfr-tag")].map((n) => [n.textContent, n.getBoundingClientRect()]).concat([...document.querySelectorAll('.cfr-ridge>path[fill*="cfr-m"]')].map((n) => { const b = n.getBoundingClientRect(), x = (b.left + b.right) / 2; return ["a peak", { left: x - 4, right: x + 4, top: b.top }]; }));
      things.forEach(([says, b]) => words.forEach((w) => { if (b.left < w.r.right && b.right > w.r.left && b.top < w.r.bottom) hit.push(says + " on " + w.says); }));
      return { names: document.querySelectorAll(".cfr-tag").length, averages: words.filter((w) => /per student$/.test(w.says) && w.r.width > 40).length, hit: hit.slice(0, 5) };
    });
    out.push({ name: `no mountain or its name stands on the words above it, at ${width} by ${height}, and both averages show`, ok: s.names > 0 && s.averages === 2 && !s.hit.length, detail: JSON.stringify(s) });
  }
  return out;
}
/* This week in the colleges, beside the figures or under them, with its longest sentences. On each window, as every sentence comes:
   its words stand clear of the figures, of the words by the range and of every name on it; each college it names is lit, and each
   lit name hangs on its thread over its own mountain or bars; the first named always has its name; and nothing else on the page
   moves. Its words are tall enough to press, and the page is never wider than the window. */
async function cobiFrontWeek(page) {
  const out = [];
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height, look] of [[1920, 1080, "mountains"], [1440, 900, "mountains"], [1440, 900, "bars"], [1280, 600, "mountains"], [1100, 800, "mountains"], [901, 800, "mountains"], [900, 800, "mountains"], [600, 800, "mountains"], [390, 844, "mountains"], [390, 844, "bars"], [320, 700, "mountains"]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    await frontLook(page, look);
    const s = await page.evaluate(() => {
      const g = document.createRange(), $ = (q, n) => Array.from((n || document).querySelectorAll(q)), box = (n) => n.getBoundingClientRect(), ink = (n) => { g.selectNodeContents(n); return g.getBoundingClientRect(); };
      const week = document.querySelector(".cfr-week"), next = week.querySelector('[data-cfr-turn="next"]'), svg = document.querySelector(".cfr-range svg"), bad = new Set(), lit = [], names = [];
      const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5, stays = (n) => !n.matches(".cfr-yields,.cfr-goes");
      const places = () => $(".cfr-fig,.cfr-week h2,.cfr-turns .cfr-w,.cfr-how .cfr-w,.cfr-range,.header,.cfr-home").map((n) => { const r = box(n); return [r.left, r.top, r.width, r.height].join(); }).join(" "), first = places();
      const count = $(".cfr-lines p").length;
      for (let i = 0; i < count; i++) {
        const now = week.querySelector(".cfr-now"), named = $("[data-cfr-college]", now), tags = $(".cfr-tags>.cfr-tag,.cfr-lights>.cfr-tag").filter(stays), glows = $(".cfr-lights>.cfr-glow").filter(stays).map((n) => parseFloat(n.style.left)), short = (n) => n.textContent.replace(/ (?:Community )?College$/, "").replace("Los Angeles", "LA");
        const mine = [ink(week.querySelector("h2")), ink(now)].concat($(".cfr-turns .cfr-w", week).filter((n) => n.offsetParent).map(box)), figures = $(".cfr-fig").map(box), words = $(".cfr-per,.cfr-yr .cfr-w,.cfr-how .cfr-w").map(ink);
        mine.forEach((r) => { if (r.left < 0 || r.right > innerWidth) bad.add(i + ": out of the window"); if (figures.concat(words).some((w) => meet(r, w))) bad.add(i + ": on the figures or the words by the range"); tags.forEach((t) => { if (meet(r, box(t))) bad.add(i + ": on the name " + t.textContent); }); });
        tags.forEach((t, k) => { if (words.some((w) => meet(ink(t), w))) bad.add(i + ": " + t.textContent + " on the words above it"); if (tags.slice(k + 1).some((o) => meet(ink(t), ink(o)))) bad.add(i + ": " + t.textContent + " on another name"); });
        $(".cfr-lights>.cfr-tag").filter(stays).forEach((t) => { const over = parseFloat(t.style.left) + parseFloat(t.style.getPropertyValue("--cfr-aside")); if (!glows.some((x) => Math.abs(x - over) < 1)) bad.add(i + ": the thread of " + t.textContent + " misses its mountain"); if (!named.some((n) => short(n) === t.textContent)) bad.add(i + ": " + t.textContent + " is not in the sentence"); });
        if (named.length && !tags.some((t) => t.textContent === short(named[0]))) bad.add(i + ": " + short(named[0]) + " has no name over it");
        if (new Set(tags.map((t) => t.textContent)).size !== tags.length) bad.add(i + ": a name twice");
        if (places() !== first) bad.add(i + ": something moved");
        lit.push(glows.length + " of " + named.length); names.push(named.filter((n) => tags.some((t) => t.textContent === short(n))).length);
        next.click();
      }
      return { lit: lit.join(", "), names: names.join(), letters: getComputedStyle(week.querySelector(".cfr-lines")).fontSize, press: Math.min(...$(".cfr-turns .cfr-w", week).filter((n) => n.offsetParent).map((n) => box(n).height)), sideways: document.documentElement.scrollWidth - innerWidth, bad: [...bad].slice(0, 6) };
    });
    out.push({ name: `this week in the colleges stands clear and lights the colleges it names, on the ${look} at ${width} by ${height}`, ok: s.lit === "3 of 3, 3 of 3, 3 of 3, 1 of 1, 0 of 0" && (width < 1440 || s.names === "3,3,3,1,0") && s.press >= 24 && s.sideways <= 0 && !s.bad.length, detail: JSON.stringify(s) });
  }
  await frontLook(page, "mountains");
  await page.emulateMedia({ reducedMotion: null });
  return out;
}
/* On view, on each window: every place's name and line stand over its picture, from its left edge; the pictures of a row start at one
   height, whatever the length of a line; and a press on any picture is a press on the name. CPL Pathways' card then goes once round its
   featured programs: the picture and the words are the same program's, the words under it are tall enough to press, inside the card and
   clear of one another, and nothing else on the page moves. The page is never wider than the window. */
async function cobiFrontCards(page) {
  const out = [];
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1920, 1440, 1024, 901, 900, 768, 701, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(300);
    const s = await page.evaluate(async () => {
      const $ = (q, n) => Array.from((n || document).querySelectorAll(q)), box = (n) => n.getBoundingClientRect(), bad = new Set(), figures = $(".cfr-hang figure"), rows = {};
      for (const f of figures) {
        const name = f.querySelector("figcaption a"), line = f.querySelector("figcaption>span"), pic = f.querySelector(".cfr-pic"), says = name.textContent;
        pic.scrollIntoView({ block: "center" });
        const [a, b, c] = [name, line, pic].map(box), at = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2), top = Math.round(c.top + scrollY);
        if (!(a.bottom <= b.top + 1 && b.bottom <= c.top && c.top - b.bottom < 90)) bad.add(says + ": its name and line are not just over its picture");
        if (Math.abs(a.left - c.left) > 1 || a.height < 24) bad.add(says + ": its name is off the picture's edge, or under 24px");
        if (!at || at.closest("a") !== name) bad.add(says + ": its picture does not open it");
        const row = Math.round(box(f).top + scrollY); (rows[row] = rows[row] || new Set()).add(top);
      }
      Object.values(rows).forEach((r) => { if (Math.max(...r) - Math.min(...r) > 1) bad.add("the pictures of a row start at " + [...r].join(", ")); });
      const card = document.querySelector(".cfr-feat").closest("figure"), feat = card.querySelector(".cfr-feat"), next = feat.querySelector('[data-cfr-turn="next"]'), egs = $(".cfr-egs a", feat), met = [];
      const places = () => $(".cfr-hang figure,.cfr-hang figcaption,.cfr-pic,.cfr-feat,.cfr-feat .cfr-turns>*,.cfr-foot").map((n) => { const r = box(n); return [r.left, r.top + scrollY, r.width, r.height].map((x) => x.toFixed(1)).join(); }).join(" ") + " " + document.documentElement.scrollHeight, first = places();
      for (let i = 0; i < egs.length; i++) {
        const words = $(".cfr-now", feat), shown = $(".cfr-pic .cfr-now", card), is = words.length === 1 && shown.length === 1 && shown[0].naturalWidth > 0 && shown[0].src.includes("_" + /record\/(\w+)/.exec(words[0].hash)[1] + ".");
        met.push(words.map((n) => n.textContent.split(",")[0]).join("+")); if (!is) bad.add(met[i] + ": its picture and its words are not one program's");
        const press = words.concat($(".cfr-turns>*", feat)).filter((n) => n.offsetParent), c = box(card);
        press.forEach((n, k) => { const r = box(n); if (r.height < 24 || r.left < c.left - 1 || r.right > c.right + 1 || r.top < box(card.querySelector(".cfr-pic")).bottom) bad.add(n.textContent + ": under 24px, out of the card or on its picture"); press.slice(k + 1).forEach((o) => { const q = box(o); if (r.left < q.right && q.left < r.right && r.top < q.bottom - 1 && q.top < r.bottom - 1) bad.add(n.textContent + " lies on " + o.textContent); }); });
        if (places() !== first) bad.add(met[i] + ": something moved");
        const now = words[0]; next.click();
        for (let w = 0; w < 60 && now.classList.contains("cfr-now"); w++) await new Promise((ok) => setTimeout(ok, 50));
      }
      return { places: figures.length, rows: Object.values(rows).length, met: new Set(met).size, back: feat.querySelector(".cfr-now").textContent.split(",")[0] === met[0], sideways: document.documentElement.scrollWidth - innerWidth, bad: [...bad].slice(0, 6) };
    });
    out.push({ name: `on view at ${width}px every name stands over its picture, and CPL Pathways' card goes round its featured programs with nothing moving`, ok: s.places === 6 && s.met === 6 && s.back && s.sideways <= 0 && !s.bad.length, detail: JSON.stringify(s) });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.emulateMedia({ reducedMotion: null });
  return out;
}
/* Opens a view of CPL Pathways by its address. The bare address is its front page (Sam, 2026-12-27); the whole state's List,
   where the College select stands, is cpl-pathways/programs. */
async function cplpwAt(page, at) {
  await page.evaluate((at) => { if (location.hash.replace(/^#/, "") !== at) location.hash = at; }, at);
}
/* A college's page, or a program in it. A target's route is the address its seed ends on: the sweep moves to the route before
   it measures, and since 2026-12-27 every address of this tab opens its own view. */
const cplpwCollege = (name, rest) => "cpl-pathways/college/" + encodeURIComponent(name) + (rest ? "/" + rest : "");
/* A program pressed in its college's List (commons_list.js loads on the tab's boot). It opens on the student's side; the
   address without /public is the college's. */
async function cplpwOpen(page, college, title) {
  await cplpwAt(page, cplpwCollege(college, "programs"));
  await page.waitForFunction((src) => {
    const re = new RegExp(src);
    return Array.from(document.querySelectorAll("#cplpw-list button.cplpwl-open")).some((b) => re.test(b.textContent));
  }, title.source, { timeout: 60000 });
  await page.evaluate((src) => {
    const re = new RegExp(src);
    const b = Array.from(document.querySelectorAll("#cplpw-list button.cplpwl-open")).find((x) => re.test(x.textContent));
    if (b) b.click();
  }, title.source);
}
/* A program's page (cpl_pathways_way.js), on the pilot file's records. side "public" is the student's; "term" is a program
   whose map has been read, with that fold open (Irvine Valley's, since Cerritos's has none), on the college's side. */
async function seedRoepRecord(page, theme, side) {
  // The motion pass loads the page without a route, so open the tab here too.
  await cplpwAt(page, "cpl-pathways/programs");
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  // The college's List, then the record's title.
  if (side === "term") { await cplpwOpen(page, "Irvine Valley College", /^Art$/); await cplpwAt(page, cplpwCollege("Irvine Valley College", "record/10265/term")); }
  else {
    await cplpwOpen(page, "Cerritos College", /^Apprenticeship: Field Ironworkers$/);
    if (side !== "public") await cplpwAt(page, cplpwCollege("Cerritos College", "record/42158"));
  }
  await cplpwDrawn(page, side === "term" ? ".cplpw-rmap" : ".cplpy-cards .cplpw-rtile");
  await closeGreeting(page);
  await page.waitForTimeout(200);
}
// The page draws its courses once its college's pathways and certifications have been asked for.
async function cplpwDrawn(page, sel) { await page.waitForSelector("#cpl-pathways-root " + sel, { state: "visible", timeout: 60000 }); }
/* Credit requests (cpl_pathways_requests.js), closed as anyone meets it, or opened by the team phrase on three sample
   requests with a letter under one. The database is stood in for, so no phrase and no person's name is real. */
async function seedRequests(page, theme, open) {
  await page.evaluate(() => {
    try { localStorage.removeItem("cpl_team_pass"); } catch (e) { /* storage blocked */ }
    const row = (id, college, code, title, credentials, name, note) => ({ id, created_at: "2026-12-2" + id + "T20:00:00Z", program_label: "", course_code: code, course_title: title, credentials, adopter_college: college, contact_name: name, contact_email: "name@example.org", note });
    const rows = [row(3, "Allan Hancock College", "AJ 162", "Ethical Hacking", "CompTIA SecurityX | CompTIA PenTest+", "First Person", "Two sections run in the spring."), row(2, "Chaffey College", "EMT 405", "Emergency Medical Technician", "Emergency Medical Technician", "Second Person", null), row(1, "Cerritos College", "WELD 100", "Welding Fundamentals", "OSHA 10", "", null)];
    // two requests to join the pilot, from the CPL Pathways tour: a box of their own under the credit requests
    [["Example College", "Third Person", "Our counselors would like to see it."], ["An Adult School", "Fourth Person", null]].forEach((x, i) => rows.push(Object.assign(row(i, x[0], null, "College CPL site pilot", "College CPL site pilot", x[1], x[2]), { program_id: "pilot:college-cpl-site" })));
    const real = window.fetch.bind(window), say = (x) => Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { "Content-Type": "application/json" } }));
    window.fetch = (u, i) => (/rpc\/team_pass_ok/.test(u) ? say(true) : /cpl_adoption_interest/.test(u) ? say(rows) : real(u, i));
  });
  await cplpwAt(page, "cpl-pathways/requests");
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, ".cplprq form");
  await closeGreeting(page);
  if (open) {
    await page.evaluate(() => { const f = document.querySelector(".cplprq form"); f.querySelector("input").value = "seed"; f.requestSubmit(); });
    await cplpwDrawn(page, ".cplprq tbody tr");
    await page.waitForFunction(() => /MAP|Open/.test((document.querySelector('.cplprq [data-l="Status"]') || {}).textContent || ""), null, { timeout: 60000 });
    await page.evaluate(() => document.querySelector('.cplprq [data-l="Letter"] button').click());
    await cplpwDrawn(page, ".cplprq-letter textarea");
  } else {
    // The sign-in form opens on the page, under the phrase.
    await page.evaluate(() => Array.prototype.filter.call(document.querySelectorAll(".cplprq .cplpf-word"), (b) => /sign-in/.test(b.textContent))[0].click());
    await cplpwDrawn(page, ".cplprq-sign input");
  }
  await page.waitForTimeout(400);
}
/* The parts of a program's page a press opens. what: "list", what a student has, with its first credential ticked;
   "bachelor" or "career", a stop of the Cerritos pathway with no record of its own; on an ordinary program, "course", the
   sidebar of a course with credit, or "bar", the college's credit page in the bottom bar. */
async function seedWay(page, theme, what) {
  const plain = what === "course" || what === "bar";
  await cplpwAt(page, plain ? cplpwCollege("Riverside City College", "record/31456/public") : cplpwCollege("Cerritos College", "record/42158" + (what === "list" ? "" : "/" + what) + "/public"));
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, what === "bachelor" || what === "list" || plain ? ".cplpy-cards .cplpw-rtile" : ".cplpy-ways li");
  await closeGreeting(page);
  await page.evaluate((what) => {
    const root = document.querySelector("#cpl-pathways-root"), at = (sel) => { const n = root.querySelector(sel); if (!n) throw new Error("not on the page: " + sel); return n; };
    if (what === "list") { at(".cplpy-have .cplpf-word").click(); at(".cplpy-ticks input").click(); }
    if (what === "course") at(".cplpw-rtile.chips .cplpw-rcode").click();
    if (what === "bar") at(".cplpy-side .cplpf-go").click();
  }, what);
  await page.waitForTimeout(400);
}

/* The classes near a college that lead to a certification its pathway gives credit for (cpl_pathways_school.js), on the
   pathway's Before college stop, from the site's own files. */
const CPLPW_CLASSES = cplpwCollege("San Diego Miramar College", "record/05100/before/public");
async function seedClasses(page, theme) {
  await cplpwAt(page, CPLPW_CLASSES);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, "ul.cplpy-near li");
  await closeGreeting(page);
  await page.waitForTimeout(400);
}

/* The adult schools and noncredit programs, and one school's own page (cpl_pathways_school.js), from the site's own files. */
const CPLPW_SCHOOLS = "cpl-pathways/schools", CPLPW_SCHOOL = CPLPW_SCHOOLS + "/Grossmont%20Adult%20School";
async function seedSchool(page, theme, hash) {
  await cplpwAt(page, hash);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, hash === CPLPW_SCHOOLS ? ".cplpsc-list li" : ".cplpsc .cplpcr-t");
  await closeGreeting(page);
  await page.waitForTimeout(400);
}

/* A course beside its program's page, Get credit below it, and the list to take along (cpl_pathways_course.js,
   cpl_pathways_list.js), each at its own address on the Cerritos record. The sweep reads no table, so the course's outcomes
   and the colleges on its shared ID are answered here, in the live reads' shape. ticked: the word that opens the part from
   the list of what a student has, with two trainings ticked. */
const cplpwPart = (rest) => cplpwCollege("Cerritos College", "record/42158/" + rest), CPLPW_COURSE = "course/IWAP%2040.63";
async function seedPart(page, theme, rest, sel, ticked) {
  const answer = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  const read = (kind, outcomes) => ({ course_code: "IWAP 40.63", kind, heading: "", outcomes, fingerprint: kind, read_run: 1, source_kind: "course_outline", source_url: "https://example.org/outline", loaded_at: "2026-12-01T12:00:00Z" });
  await page.route(/\/rest\/v1\/course_outcomes\?/, answer([read("slo", ["Identify lead on a job site.", "Choose the respirator the work asks for."]), read("objective", ["Describe the rule on lead in construction."])]));
  await page.route(/\/shared_courses\/INDT\.json/, answer({ at: "2026-12-28", colleges: ["American River College", "San Jose City College"], courses: { "INDT M1149": [[0, "IW 160", "Lead Hazard", 2], [1, "IRON 160", "Lead Hazard, First Aid", 1.5]] } }));
  // The sweep opens this address before it seeds, so what the page asked by then was refused: leave it, and come back.
  await cplpwAt(page, "cpl-pathways");
  await page.waitForSelector("#cpl-pathways-root .cplpf-front", { state: "attached", timeout: 60000 });   // not in sight: a visit that began elsewhere is asked Student, College or Partner first
  await cplpwAt(page, ticked ? cplpwCollege("Cerritos College", "record/42158/public") : cplpwPart(rest));
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, ticked ? ".cplpy-cards .cplpw-rtile" : sel);
  await closeGreeting(page);
  if (ticked) await page.evaluate((word) => {
    const root = document.querySelector("#cpl-pathways-root");
    root.querySelector(".cplpy-have .cplpf-word").click();
    Array.from(root.querySelectorAll(".cplpy-ticks input")).slice(0, 2).forEach((b) => b.click());
    Array.from(root.querySelectorAll(".cplpy-end button")).find((b) => b.textContent.indexOf(word) === 0).click();
  }, ticked);
  await cplpwDrawn(page, sel);
  await page.waitForTimeout(400);
}

/* The certifications of a program's page (cpl_pathways_certs.js): the three kinds of chip under its title and on its
   courses' cards, then the list below the courses with one candidate's row marked, as its chip leaves it. what "course": a
   course's details instead, with what CPL-AI rated. Main builds the published files, so a small stand-in answers here. */
async function seedChips(page, theme, what) {
  const answer = (body) => (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  const NCCER = "National Center for Construction Education and Research (NCCER)", AWS = "American Welding Society (AWS)";
  await page.route(/\/library\/adopt\/fields\/index\.json/, answer({ schema: 1, programs: { "15.0613": "42158" }, issuers: [], held: {},
    rule: { stop: "and for in of the to with", plain: "certified certification level registered technician", soft: "manag serv system technology", ends: "ings ing ers er ors or ed es s" },
    confidence: { same: { all: 82, most: 75, part: 70, one: 34 }, near: { all: 82, most: 61, part: 44 } },
    rated: { names: [["AWS Certified Welder (CW)", AWS, "AWS"], ["NCCER Rigger", NCCER, "NCCER", "", "", ["Rio Hondo College", "Santa Ana College"]], ["CompTIA Data+", "CompTIA", "CompTIA"]],
      // two courses: a card shows two kinds at most, so one with all three leaves its request to its details
      colleges: { "Cerritos College": { "IWAP40.63": "0.1.5.6 1.1.4.6.1 2.2.3.6", "IWAP40.50": "0.1.5.6" } } } }));
  await page.route(/\/library\/adopt\/fields\/15\.json/, answer({ schema: 1, issuers: [[NCCER, "NCCER"], [AWS, "AWS"]], fields: { "15.0613": [
    ["Reinforcing Ironworker", 0, "", "https://www.nccer.org/"], ["Structural Ironworker", 0, "", "https://www.nccer.org/"], ["Certified Ironworker", 1], ["Ironworker Foreman", 0],
    ["Certified Welding Engineer", 1, "", "https://www.aws.org/"], ["Ironworker Safety Supervisor", 0], ["Certified Resistance Welding Technician", 1]] } }));
  await page.reload({ waitUntil: "domcontentloaded" });   /* the page had already asked, and been refused */
  // The motion pass loads the page without a route, so open the program here too.
  await cplpwAt(page, what === "course" ? cplpwPart(CPLPW_COURSE) : cplpwCollege("Cerritos College", "record/42158/public"));
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, ".cplpy-main > .cplpyq .cplpyq-chip.request");
  await cplpwDrawn(page, ".cplpw-rtile .cplpyq-chip.request");
  await closeGreeting(page);
  if (what === "course") await cplpwDrawn(page, ".cplpyc-side section.request");
  else {
    await page.evaluate(() => document.querySelector("#cpl-pathways-root .cplpy-main > .cplpyq .cplpyq-chip.request").click());
    await cplpwDrawn(page, ".cplpyq-rows > li.at");
  }
  await page.waitForTimeout(400);
}

/* What adult schools and noncredit programs teach toward, on a college's credentials (cpl_pathways_taught.js): the Adult
   ed filter, and the programs of a certification no college gives credit for, beside the list. Both files are the site's. */
const CPLPW_TAUGHT = cplpwCollege("Cerritos College", "credentials/adult-ed");
async function seedTaught(page, theme) {
  await cplpwAt(page, CPLPW_TAUGHT);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, "#cplpwc-host .cplpt-label:visible");
  await closeGreeting(page);
  // The label under the credential's name on a phone, the one in its column otherwise.
  await page.evaluate(() => Array.from(document.querySelectorAll("#cplpwc-host .cplpt-label")).find((b) => /^Medical assistant/.test(b.dataset.of) && b.offsetParent).click());
  await cplpwDrawn(page, "#cplpwc-panel table tbody tr");
  await page.waitForTimeout(400);
}

/* One credential's page (cpl_pathways_credential.js), on the site's own files. The college's programs that list the
   credit's courses stand in for the database: Moreno Valley's own 13 for the EMT certification, read 2026-12-30. */
const CPLPW_CRED = "cpl-pathways/credential/Emergency%20Medical%20Technician", CPLPW_CRED_AT = cplpwCollege("Moreno Valley College", "credential/Emergency%20Medical%20Technician");
const EMT_PROGRAMS = [["30144", "Early Childhood Education", "A.S. Degree", "KIN-30"], ["30145", "Early Childhood Education", "Certificate of Achievement", "KIN-30"], ["30158", "Fire Technology", "A.S. Degree", "EMS-50 EMS-51"],
  ["30159", "Fire Technology", "Certificate of Achievement", "EMS-50 EMS-51"], ["30160", "Firefighter Academy", "A.S. Degree", "EMS-50 EMS-51"], ["30161", "Firefighter Academy", "Certificate of Achievement", "EMS-50 EMS-51"],
  ["30164", "Kinesiology, Health and Wellness", "A.A. Degree", "KIN-30"], ["37440", "Kinesiology", "A.A- T Degree", "KIN-30"], ["40586", "Fitness Professionals", "Certificate of Achievement", "KIN-30"],
  ["41544", "Emergency Management and Homeland Security - Emergency Medical Services", "A.S. Degree", "EMS-50 EMS-51"], ["41738", "Emergency Management and Homeland Security", "Certificate of Achievement", "EMS-50 EMS-51"],
  ["41743", "Emergency Management and Homeland Security", "A.S. Degree", "EMS-50 EMS-51"], ["41752", "Emergency Management and Homeland Security - Emergency Medical Services", "Certificate of Achievement", "EMS-50 EMS-51"]];
/* A certification no college gives credit for yet: the colleges that teach it, and credit in the same work. The class list
   says which certifications those are (it is built again every night), so this opens one of them, phlebotomy while it is one. */
const CPLPW_TEACH = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "library/adult-ed-cpl-starting-points/classes_by_credential.json"), "utf8")).teach || {};
const CPLPW_NONE = CPLPW_TEACH["Phlebotomy technician (CPT1)"] ? "Phlebotomy technician (CPT1)" : Object.keys(CPLPW_TEACH)[0];
const CPLPW_NONE_AT = "cpl-pathways/credential/" + encodeURIComponent(CPLPW_NONE);
async function seedNoCredit(page, theme) {
  await cplpwAt(page, CPLPW_NONE_AT);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, ".cplpcr-teach tbody tr");
  await closeGreeting(page);
  await page.waitForTimeout(400);
}
async function seedCredential(page, theme, at) {
  await page.route(/program_requirement_records\?select=control_number,program_title,award,courses/, (r) => r.fulfill({ json: EMT_PROGRAMS.map((x) => ({ control_number: x[0], program_title: x[1], award: x[2],
    courses: Object.fromEntries(x[3].split(" ").map((c) => [c, { here: { exhibits: [{ credential: "Emergency Medical Technician" }] } }])) })) }));
  await cplpwAt(page, "cpl-pathways");   // the page may have asked before the stand-in stood: it asks again when opened again
  await page.waitForTimeout(600);
  await cplpwAt(page, at);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, ".cplpcr-skills li");
  await cplpwDrawn(page, at === CPLPW_CRED ? ".cplpcr-t tbody tr" : ".cplpcr-route li:nth-child(5)");
  await closeGreeting(page);
  await page.waitForTimeout(400);
}

/* Request Adopt beside a program's page, and Request recorded, the page after it (cpl_pathways_sent.js), as a college
   reads them. at: the program and the course, one with a single exhibit or one with several and their details shown. sent:
   on to the page after. The form's send is stood in for before anything is pressed, so no request is made. */
const CPLPW_ASK = cplpwPart(CPLPW_COURSE), CPLPW_ASK_MANY = cplpwCollege("Riverside City College", "record/31456/course/ADJ-1");
async function seedAsk(page, theme, at, sent) {
  await cplpwAt(page, at + "/adopt");
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, ".cplpys-form .cpladp-form");
  await closeGreeting(page);
  await page.evaluate((sent) => {
    const side = document.querySelector("#cpl-pathways-root .cplpys-form"), at = (sel) => side.querySelector(sel);
    window.CPL_ADOPT_PANEL.send = () => Promise.resolve({ ok: true });
    if (!sent) { at(".cpladp-details").click(); at(".cpladp-send").click(); return; }   // what is missing is said in red
    Array.from(side.querySelectorAll(".cpladp-row input")).slice(0, 2).forEach((b) => { b.checked = true; });
    at("[name=contact_email]").value = "name@example.org";
    at(".cpladp-send").click();
  }, !!sent);
  if (sent) await cplpwDrawn(page, ".cplpys .cplpf-card p");
  if (sent === "letter") {   // the letter that goes with the request, beside the page (cpl_letter.js)
    await page.evaluate(() => document.querySelector("#cpl-pathways-root .cplpys-next button").click());
    await cplpwDrawn(page, ".cplpw-cside .cpllt textarea");
  }
  await page.waitForTimeout(400);
}

/* The pages a bachelor's stop opens where the degree's own record has not been read: a course map written by hand, or the
   degree's card in the bachelor's directory. Both end on the line of sources. */
const CPLPW_MAP = cplpwCollege("Cerritos College", "pathway/cerritos-field-ironworker-bs"), CPLPW_CARD = cplpwCollege("Rio Hondo College", "pathway/0948-rio-hondo-automotive-technology");
async function seedDegree(page, theme, at) {
  await cplpwAt(page, at);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await cplpwDrawn(page, ".cplpw-dsrc a");
  await closeGreeting(page);
  await page.waitForTimeout(200);
}

// CPL Pathways' Industry certs sidebar on a catalog record (Sam, 2026-11-27). Cerritos's A.S. 42158 has no entry in
// kb/status/program_certs/, so the seed hands the tab's cache one with both groups (a certification in both marked),
// then opens the record and the sidebar.
const CERTS_SEED = { "42158": {
  earns_cpl_here: [
    { t: "OSHA 30-Hour Construction", i: "U.S. Occupational Safety and Health Administration", courses: ["IWAP 40.07"],
      exhibits: ["MAPICA-RA4P-1-001"], both: true },
    { t: "Rigging Qualification", i: "NCCER", courses: ["IWAP 40.50", "IWAP 41.09"], exhibits: [] }],
  prepares_for: [
    { key: "osha", name: "OSHA 10- or 30-hour card", issuer: "U.S. Occupational Safety and Health Administration",
      from: "outcomes", quote: "Earn the OSHA 30 card before the field placement.", both: true },
    { key: "aws_weld", name: "AWS welding certification", issuer: "American Welding Society", from: "careers",
      quote: "AWS certified structural welder" }] } };
async function seedRoepCerts(page, theme) {
  await cplpwAt(page, "cpl-pathways/programs");
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => window.CPL_PATHWAYS_TAB && window.CPL_PATHWAYS_TAB._certCache, null, { timeout: 60000 });
  await page.evaluate((seed) => { window.CPL_PATHWAYS_TAB._certCache.colleges["Cerritos College"] = seed; }, CERTS_SEED);
  await cplpwOpen(page, "Cerritos College", /^Apprenticeship: Field Ironworkers$/);
  await cplpwAt(page, cplpwCollege("Cerritos College", "record/42158"));
  await page.waitForFunction(() => document.querySelector(".cplpw-rcerts-open"), null, { timeout: 30000 });
  await closeGreeting(page);
  await page.evaluate(() => document.querySelector(".cplpw-rcerts-open").click());
  await page.waitForTimeout(300);
}

// CPL Pathways' catalog records as the table serves them (Sheet 65 card 2, S367). The
// sweep aborts the table reads, so the seed hands the tab the list it would have read
// (the pilot's programs, a record with a long title and a low confidence, and one record no
// read has fetched) through the tab's own landing path, then opens one of the two:
//   "low"        the record as a college sees it, with its catalog check: the measures, a
//                difference of 60 courses in a fold, one of each other kind, and the notes;
//   "failed"     a record whose read fails (the sweep aborts it), which says so.
async function seedRoepTable(page, theme, which) {
  await cplpwAt(page, "cpl-pathways/programs");
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => {
    const T = window.CPL_PATHWAYS_TAB;
    const s = document.querySelector("#cpl-pathways-root select.cplpw-colsel");
    return T && T._roepTable && s && s.options.length > 1;
  }, null, { timeout: 60000 });
  await page.evaluate((which) => {
    const T = window.CPL_PATHWAYS_TAB, R = T._roepTable;
    const file = (window.CPL_PATHWAYS_ROEP || {}).programs || [];
    const base = file.find((p) => /Field Ironworkers/.test(p.title)) || file[0];
    const lbcc = { college: "Long Beach City College", control_number: "37305",
      program_title: "Ironworking Technology: Reinforcing and Structural Field Practice", award: "Certificate of Achievement", bar: 9, low: { bar: 9, says: ["The page prints none of the courses the state lists."] } };
    const unread = { college: "Norco College", control_number: "90001", program_title: "A Record No Read Has Fetched", award: "A.S. Degree" };
    R.index = [lbcc, unread].concat(file.map((p) => ({ college: p.college, control_number: p.control_number,
      program_title: p.title, award: p.award, bar: 88 })));
    const disp = JSON.parse(JSON.stringify(base.display));
    const said = (text, coci) => ({ kind: "Catalog and state file differ", text, coci });
    disp.checks = Object.assign({}, disp.checks, { coverage: { placed: 0, listed: 60 }, arithmetic: "incomplete", flags: [{ code: "text_truncated", words: "The page's text ran past the reader's limit, so the end of the program's section may be missing from the record." }],
      confidence_bar: { value: 9, factors: { source: 100, catalog_year: 100, heading_match: 20, unit_arithmetic: 20, course_list_match: 10 } } });
    disp.gaps = Array.from({ length: 60 }, (_, i) => said("The state's Program Course File lists IRON " + (100 + i) + "; the reader found it not in the text."))
      .concat(said("The catalog prints WELD 41 for this program, and the state's Program Course File carries it there: the program points at WELD 41 CCC000123456, Inactive in COCI.", [{ code: "WELD 41", status: "Inactive", program_ccn: "CCC000123456", current_ccn: "CCC000654321" }]),
        said("The catalog prints WELD 51, WELD 52 for this program; the state's Program Course File does not list them."),
        { kind: "Reader's note", text: "The supplied text is cut off partway through the second list." });
    R.records[lbcc.college + "|" + lbcc.control_number] = { key: lbcc.college + "|" + lbcc.control_number, table: true,
      college: lbcc.college, control_number: lbcc.control_number, title: lbcc.program_title, award: lbcc.award,
      catalog_year: base.catalog_year, source_url: base.source_url, platform: "custom_html", measure: base.measure,
      record: base.record, display: disp };
    R.error = null;
    T._roepIndexLanded();
  }, which);
  if (which === "failed") await cplpwOpen(page, "Norco College", /^A Record No Read Has Fetched$/);
  else await cplpwOpen(page, "Long Beach City College", /^Ironworking Technology: Reinforcing/);
  await cplpwAt(page, which === "failed" ? cplpwCollege("Norco College", "record/90001") : cplpwCollege("Long Beach City College", "record/37305"));
  await closeGreeting(page);
  await page.waitForTimeout(400);
}

/* A search and a college's page (Sam, 2026-12-27, on the mock of the nine views), each holding everything it can: pathways of
   several programs, a low confidence bar, a general education pattern, a program the current catalog does not print, the
   credentials. The pathways, the careers and the credentials are the repository's own files; the sweep reads no table, so
   the rows are handed to the tab through its own landing path. at: the address. view: the side View as names. press: words
   pressed in turn, or summaries opened. reviewer: signed in, the record checks answered here. On a college's page seen as the
   college, what its staff's cards read of My College's tables is answered too (STAFF_SEED), with no name and no address of
   anyone's; the benchmarks and the veterans' row are the repository's own. */
const CERT = "Certificate of Achievement", LOW_FLAG = "The program\u2019s units as read do not add up to the total the catalog prints, and no catalog wording explains the difference yet.";
const FOUND_SEED = { rows: [["American River College", "12154", "Ironworkers Apprenticeship", "A.A. Degree", 17, 3, 18], ["American River College", "20126", "Ironworkers Apprenticeship", CERT, 17, 3, 18],
    ["American River College", "40617", "Ironworkers Apprenticeship Level I", CERT, 17, 3, 18], ["American River College", "40618", "Ironworkers Apprenticeship Level II", CERT, 17, 3, 18],
    ["Cerritos College", "42158", "Apprenticeship: Field Ironworkers", "A.S. Degree", 24, 3, 24], ["Cerritos College", "36002", "Apprenticeship: Field Ironworkers Reinforcing", CERT, 16, 2, 16],
    ["Cerritos College", "36003", "Apprenticeship: Field Ironworkers Structural", CERT, 16, 2, 16], ["Cerritos College", "02219", "Physical Education", "A.A. Degree", 4, 15, 153, 50],
    ["Cerritos College", "24102", "Pre-Apprenticeship", "Noncredit program", 4, 0, 4], ["Cerritos College", "18481", "Welding Technology: Welding Fabrication and Layout", CERT, 0, 4, 9, 17],
    ["San Jose City College", "44925", "Ironworking", CERT, 0, 5, 8], ["Cerritos College", "99001", "Cal-GETC", CERT, 2, 5, 40, "pattern"]],
  absent: [{ college: "Cerritos College", control: "99002", title: "Ironworker Welding, Second Year", award: CERT, bar: 20, says: ["A read of the college\u2019s whole catalog listing found no page for this program."] }] };
const STAFF_SEED = {
  map_colleges: [{ college_id: 901, college_name: "Cerritos College", variants: [] }],
  map_college_credit_summary: [{ college_id: 901, suppressed: false, students: 512, dormant_credits: 5161, articulated_waiting: 126, applied_credits: 318, applied_in_plan: 150, transcribed_credits: 84 }],
  map_college_contacts: [Object.assign({ college: "Cerritos College", landing_page_url: "https://example.org/", faculty_lead: null, certifying_official: null },
    ...["primary_contact", "cpl_coordinator", "cpl_counselor", "articulation_officer", "vpaa", "vpss"].map((k) => ({ [k]: "Name on file", [k + "_email"]: "name@example.org" })))],
  map_college_cr_waiting: [{ course_type: "Area Credit", credit_rec: "Physical education", sum_articulated_credits: 84, distinct_students: 28 }, { course_type: "Elective Credit", credit_rec: "Leadership", sum_articulated_credits: 42, distinct_students: 14 }],
  program_source_registry: [{ college: "Cerritos College" }],
  program_record_college_items: [["Physical Education", "02219", 3], ["Welding Technology: Welding Fabrication and Layout", "18481", 2]].flatMap(([t, c, n]) => Array.from({ length: n }, (_, i) => (
    { program_title: t, control_number: c, award: "A.A. Degree", catalog_year: "2026-2027", n: i + 1, kind: "Catalog and state file differ", text: "The catalog prints a course for this program that the state\u2019s Program Course File does not list." })))
};
async function seedFound(page, theme, at, view, press, reviewer) {
  if (view === "College" && /^cpl-pathways\/college\//.test(at)) await page.route(/\/rest\/v1\/(map_colleges|map_college_credit_summary|map_college_contacts|map_college_cr_waiting|map_college_cr_unit|program_source_registry|program_record_college_items)(_pub)?\?/, (route) => {
    const t = /\/rest\/v1\/([a-z_]+?)(_pub)?\?/.exec(route.request().url())[1];
    return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(STAFF_SEED[t === "map_college_cr_unit" ? "map_college_cr_waiting" : t]) });
  });
  const PASS = { coverage: true, invented: true, arithmetic: "equal" }, answers = {
    coci_college_programs: [{ control_number: "42158" }, { control_number: "02219" }, { control_number: "A3" }],
    program_requirement_records: [{ control_number: "42158", checks: PASS, loaded_at: "2026-10-21T08:00:00Z" }, { control_number: "02219", checks: { coverage: false, invented: true, arithmetic: "equal" }, loaded_at: "2026-10-20T08:00:00Z" }],
    course_outcomes: [{ course_code: "FIRE 1", outcomes: ["a", "b"], source_kind: "course_outline" }],
    coci_program_courses: [{ course_code: "FIRE 1" }, { course_code: "FIRE 2" }] };
  if (reviewer) await page.route(/\/rest\/v1\/(coci_college_programs|program_requirement_records|course_outcomes|coci_program_courses)\?.*college=eq\./, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(answers[/\/rest\/v1\/([a-z_]+)\?/.exec(route.request().url())[1]] || []) }));
  await cplpwAt(page, "cpl-pathways");
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => window.CPL_PATHWAYS_TAB && window.CPL_PATHWAYS_COLLEGE && window.CPL_BACCALAUREATES && window.CPL_COMMONS_LIST && document.querySelector("#cpl-pathways-root .cplpf")
    && (window.CPL_PATHWAYS_TAB._roepTable.error || window.CPL_PATHWAYS_TAB._roepTable.index), null, { timeout: 60000 });
  await closeGreeting(page);
  await page.evaluate(({ seed, flag, reviewer }) => {
    const T = window.CPL_PATHWAYS_TAB, R = T._roepTable, S = window.CPL_SESSION, who = { access_token: ["s", "e", "d"].map((x) => x.repeat(20)).join("."), email: "reviewer@example.org", expires_at: 4102444800 };
    if (reviewer && S) { S.get = () => who; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(who); }
    R.index = seed.rows.map((r) => Object.assign({ college: r[0], control_number: r[1], program_title: r[2], award: r[3], checked: r[1] === "42158", counts: { here: r[4], adopt: r[5], consider: 0, courses: r[6] } },
      r[7] === "pattern" ? { ge: true } : r[7] ? { low: { bar: r[7], says: r[7] === 50 ? [flag] : [] } } : {}));
    R.absent = seed.absent; R.error = null; R.reading = false; R.counted = true;
    T._roepIndexLanded();
  }, { seed: FOUND_SEED, flag: LOW_FLAG, reviewer: !!reviewer });
  await cplpwAt(page, at);
  await cplpwDrawn(page, /\/programs$/.test(at) ? "#cplpw-list button.cplpwl-open" : ".cplps-rows > li, #cpl-pathways-root .cplps-again");
  for (const w of [view].concat(press || [])) if (w) {
    // A credential's words come with a file of their own.
    await page.waitForFunction((w) => {
      const b = Array.from(document.querySelectorAll("#cpl-pathways-root button, #cpl-pathways-root summary")).find((x) => x.offsetParent && x.textContent.trim().replace(/\s+/g, " ").indexOf(w) === 0);
      if (b && b.getAttribute("aria-pressed") !== "true") b.click();
      return !!b;
    }, w, { timeout: 60000, polling: 200 });
    if (w === "College") await page.waitForFunction(() => /Credentials (to adopt first|that earn CPL)/.test(document.querySelector("#cpl-pathways-root").textContent)
      && !Array.from(document.querySelectorAll(".cplpm-says")).some((x) => !x.hidden && /^Reading/.test(x.textContent)), null, { timeout: 60000 });
  }
  await page.waitForTimeout(500);
}

// CPL Pathways' front page and Sierra's guide (Sam, 2026-12-27). The published list is built at publish and the
// sweep aborts the table's reads, so the seed hands the tab a short list with its counts, through the tab's own landing
// path; the stories and the ladder files are the repository's own. what: "front", "guide" (its college step) or "end" (its
// suggestion); view, the side View as names.
const PATHWAYS_SEED = [["Cerritos College", "42158", "Apprenticeship: Field Ironworkers", "A.S. Degree", 24, 3, 0, 24],
  ["Cerritos College", "41982", "Community Health Worker", "Certificate of Achievement", 0, 2, 0, 9],
  ["Santa Ana College", "04207", "Automotive Technology", "A.S. Degree", 10, 4, 0, 12],
  ["West Los Angeles College", "08182", "Aviation Maintenance Technician", "A.S. Degree", 14, 1, 0, 16],
  ["Norco College", "50001", "Ironworking Fundamentals", "Certificate of Achievement", 3, 2, 1, 6],
  ["Foothill College", "12050", "Respiratory Therapy", "A.S. Degree", 2, 5, 0, 21]];
/* A partner's own path, Cal-JAC's (cpl_pathways_partner.js). The Credential Catalog's file and the statewide
   recommendations are this tree's own; Moreno Valley's fire program joins the seeded rows, so the path has its degree. */
const CPLPW_PARTNER = "cpl-pathways/partner/cal-jac";
async function seedPartner(page, theme) {
  await cplpwAt(page, CPLPW_PARTNER);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => window.CPL_PATHWAYS_TAB && window.CPL_PATHWAYS_PARTNER && window.CPL_PATHWAYS_CREDENTIAL
    && (window.CPL_PATHWAYS_TAB._roepTable.error || window.CPL_PATHWAYS_TAB._roepTable.index), null, { timeout: 60000 });
  await closeGreeting(page);
  await page.evaluate((rows) => {
    const T = window.CPL_PATHWAYS_TAB, R = T._roepTable;
    R.index = rows.map((r) => ({ college: r[0], control_number: r[1], program_title: r[2], award: r[3], counts: { here: r[4], adopt: r[5], consider: r[6], courses: r[7] } }));
    R.error = null; R.reading = false; R.counted = true;
    T._roepIndexLanded();
  }, PATHWAYS_SEED.concat([["Moreno Valley College", "41745", "Fire Technology", "Certificate of Achievement", 0, 4, 0, 9]]));
  await page.waitForFunction(() => document.querySelectorAll("#cpl-pathways-root .cplppt table").length === 3, null, { timeout: 30000 });
  await page.waitForTimeout(400);
}

async function seedPathways(page, theme, what, view) {
  await cplpwAt(page, "cpl-pathways" + (what === "guide" || what === "end" ? "/guide" : ""));
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => window.CPL_PATHWAYS_TAB && window.CPL_BACCALAUREATES && window.CPL_COMMONS_LIST && document.querySelector("#cpl-pathways-root .cplpf")
    && (window.CPL_PATHWAYS_TAB._roepTable.error || window.CPL_PATHWAYS_TAB._roepTable.index), null, { timeout: 60000 });
  await closeGreeting(page);
  await page.evaluate((rows) => {
    const T = window.CPL_PATHWAYS_TAB, R = T._roepTable;
    R.index = rows.map((r) => ({ college: r[0], control_number: r[1], program_title: r[2], award: r[3], counts: { here: r[4], adopt: r[5], consider: r[6], courses: r[7] } }));
    R.error = null; R.reading = false; R.counted = true;
    T._roepIndexLanded();
  }, PATHWAYS_SEED);
  const press = (words) => page.evaluate((w) => {
    const b = Array.from(document.querySelectorAll("#cpl-pathways-root button")).find((x) => x.textContent.trim() === w);
    if (!b) throw new Error("no button: " + w);
    b.click();
  }, words);
  // The front page asks who is reading first; a view named here is that answer.
  if (view) await page.evaluate((w) => { const b = Array.from(document.querySelectorAll("#cpl-pathways-root .cplpf-side")).find((x) => x.querySelector("b").textContent === w); if (!b) throw new Error("no side: " + w); b.click(); }, view);
  if (what === "guide" || what === "end") for (const w of ["Student or future student", "Career", "Starting fresh"].concat(what === "end" ? ["Any college"] : [])) await press(w);
  await page.waitForTimeout(400);
}

// Seeds the Program Requirements tab's Progress view with the shape of
// 2026-10-18 (S415; first seeded S343). The sweep aborts every request off the
// origin, so the tab's Supabase reads fail; the status file (kb/status/program-requirements.json)
// is served and read for real.
/* The docked Sierra, full screen with a conversation (S349). Seeded through
   the real path: the reader's role is confirmed on the chip, only the chat
   function's stream is stubbed, and six questions are asked, so the first one
   expands the dock exactly as a reader's would and every answer carries the
   feedback row cpl_chat.js writes. One answer carries a table wider than a
   phone. My College, because its Sierra is open by default. */
async function seedSierraDockFull(page, theme) {
  // Sierra docks on My College (she left Program Requirements, Sam 2026-10-14); its seed
  // paints the page whole first.
  await seedMyCollegePage(page, theme);
  // First Light's once-a-day greeting opens 650 ms after load and would cover
  // the screenshots: mark the day seen and close it if it is up.
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForFunction(() => window.CPL_CHAT && document.querySelector("#cb-assistant-mount .cplchat .cplchat-dock-btn"),
    null, { timeout: 60000 });
  await page.evaluate(async () => {
    const wrap = document.querySelector("#cb-assistant-mount .cplchat");
    const chip = Array.from(wrap.querySelectorAll(".cplchat-aud-chip")).find((b) => /Faculty/.test(b.textContent));
    if (chip) chip.click();
    const table = "\n\n| Credential | Course | Units | College | C-ID |\n|---|---|---|---|---|\n" +
      "| FIW Orientation | WELD 100 Introduction to Welding Technology | 3.0 | Cerritos College | none |\n" +
      "| Post Tensioning 3 | WELD 244 D1.1 Code Clinic | 2.0 | Santa Ana College | none |\n";
    let n = 0;
    const real = window.fetch;
    window.fetch = function (url) {
      // The chat function's request, by the name its URL ends in. Spelled as a
      // pattern so kb/_build_dependency_map.py does not read the stub as a caller.
      if (!/\/cpl-chat(\?|$)/.test(String(url))) return real.apply(this, arguments);
      const text = "Seeded answer " + (++n) + " for layout measurement, long enough to wrap on a narrow viewport " +
        "and push the dialog past its own height. Ask the [CPL coordinator](https://example.org/cpl) at the college " +
        "you plan to attend." + (n === 1 ? table : "");
      const sse = "event: text\ndata: " + JSON.stringify({ text: text }) + "\n\nevent: done\ndata: {}\n\n";
      return Promise.resolve(new Response(sse, { status: 200, headers: { "Content-Type": "text/event-stream" } }));
    };
    const idle = () => new Promise((resolve) => {
      const t0 = Date.now();
      (function poll() {
        const box = document.querySelector(".cplchat-full .cplchat-input");
        if ((box && !box.disabled) || Date.now() - t0 > 5000) resolve(); else setTimeout(poll, 30);
      })();
    });
    for (let i = 0; i < 6; i++) {
      window.CPL_CHAT.ask("Seeded question " + (i + 1) + ": I have a journey worker license as an Iron and Steel worker. What CPL can I get here?");
      await new Promise((r) => setTimeout(r, 30));
      await idle();
    }
  });
  await page.waitForTimeout(200);
}
/* Sierra AI over a COBI tab (S398: the CPL Assistant tab retired into her).
   CPL_CHAT.open() puts her full screen over whatever tab is showing; she is
   opened over Sierra Training, where the owner's "Try it in: Sierra" asks her,
   and seeded the way the dock is: the role confirmed on its chip, only the chat
   function's stream stubbed, six questions asked through open({ send: true }),
   one answer carrying a table wider than a phone. */
async function seedSierraCobiFull(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "sierra-training") location.hash = "sierra-training"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  // First Light's once-a-day greeting would cover the screenshots (see seedSierraDockFull).
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  // The tab underneath has painted (its sign-in gate, with every read aborted), so
  // nothing it adds to the page lands after the dialog has made the page inert.
  await page.waitForFunction(() => window.CPL_CHAT && typeof window.CPL_CHAT.open === "function"
    && window.CPL_SIERRA_TRAINING_TAB && !/^\s*Loading/.test((document.getElementById("sierra-training-root") || {}).textContent || ""),
    null, { timeout: 60000 });
  await page.evaluate(async () => {
    window.CPL_CHAT.open();
    const wrap = document.querySelector(".cplchat.cplchat-full");
    const chip = Array.from(wrap.querySelectorAll(".cplchat-aud-chip")).find((b) => /Faculty/.test(b.textContent));
    if (chip) chip.click();
    const table = "\n\n| Credential | Course | Units | College | C-ID |\n|---|---|---|---|---|\n" +
      "| FIW Orientation | WELD 100 Introduction to Welding Technology | 3.0 | Cerritos College | none |\n" +
      "| Post Tensioning 3 | WELD 244 D1.1 Code Clinic | 2.0 | Santa Ana College | none |\n";
    let n = 0;
    const real = window.fetch;
    window.fetch = function (url) {
      // The chat function's request, by the name its URL ends in (see seedSierraDockFull).
      if (!/\/cpl-chat(\?|$)/.test(String(url))) return real.apply(this, arguments);
      const text = "Seeded answer " + (++n) + " for layout measurement, long enough to wrap on a narrow viewport " +
        "and push the dialog past its own height. Ask the [CPL coordinator](https://example.org/cpl) at the college " +
        "you plan to attend." + (n === 1 ? table : "");
      const sse = "event: text\ndata: " + JSON.stringify({ text: text }) + "\n\nevent: done\ndata: {}\n\n";
      return Promise.resolve(new Response(sse, { status: 200, headers: { "Content-Type": "text/event-stream" } }));
    };
    const idle = () => new Promise((resolve) => {
      const t0 = Date.now();
      (function poll() {
        const box = document.querySelector(".cplchat-full .cplchat-input");
        if ((box && !box.disabled) || Date.now() - t0 > 5000) resolve(); else setTimeout(poll, 30);
      })();
    });
    for (let i = 0; i < 6; i++) {
      window.CPL_CHAT.open({ question: "Seeded question " + (i + 1) +
        ": I have a journey worker license as an Iron and Steel worker. What CPL can I get here?", send: true });
      await new Promise((r) => setTimeout(r, 30));
      await idle();
    }
  });
  await page.waitForTimeout(200);
}
// The full-screen checks every Sierra dialog shares; `what` names the one measured.
async function sierraFullScreenChecks(page, what) {
  const out = [];
  out.push(await page.evaluate((what) => {
    const w = document.querySelector(".cplchat.cplchat-full");
    const lab = w && document.getElementById(w.getAttribute("aria-labelledby") || "");
    return {
      name: what + ": a modal dialog in <body>, named",
      ok: !!w && w.parentNode === document.body && w.getAttribute("role") === "dialog" &&
        w.getAttribute("aria-modal") === "true" && !!lab && lab.textContent.trim() === "Sierra AI",
      detail: w ? "role=" + w.getAttribute("role") + ", name=" + (lab ? '"' + lab.textContent.trim() + '"' : "none") : "not expanded",
    };
  }, what));
  out.push(await page.evaluate(() => {
    const w = document.querySelector(".cplchat-full");
    // A fixed layer above the dialog (First Light's greeting) stays live on purpose.
    const above = (k) => { const cs = getComputedStyle(k); return cs.position === "fixed" && (parseInt(cs.zIndex, 10) || 0) > 11000; };
    const open = Array.from(document.body.children).filter((k) => k !== w && !k.hasAttribute("inert") &&
      !above(k) && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(k.tagName));
    return {
      name: "the page behind is inert and does not scroll",
      ok: !open.length && getComputedStyle(document.documentElement).overflowY === "hidden",
      detail: open.length + " body children not inert; html overflow-y=" + getComputedStyle(document.documentElement).overflowY,
    };
  }));
  out.push(await page.evaluate(() => {
    const w = document.querySelector(".cplchat-full");
    w.scrollTop = 0;
    const r = w.querySelector(".cplchat-inputrow").getBoundingClientRect();
    return {
      name: "the question box stays on screen while reading from the top",
      ok: r.top >= 0 && r.bottom <= window.innerHeight + 1,
      detail: "box top=" + Math.round(r.top) + ", bottom=" + Math.round(r.bottom) + ", viewport=" + window.innerHeight,
    };
  }));
  await page.evaluate(() => { const w = document.querySelector(".cplchat-full"); w.scrollTop = 0; w.focus(); });
  await page.keyboard.press("End");
  await page.waitForTimeout(300);
  out.push(await page.evaluate(() => {
    const w = document.querySelector(".cplchat-full");
    return {
      name: "End reaches the latest answer",
      ok: w.scrollTop > 0 && w.scrollTop + w.clientHeight >= w.scrollHeight - 2,
      detail: "scrollTop after End = " + Math.round(w.scrollTop) + " of " + Math.round(w.scrollHeight - w.clientHeight),
    };
  }));
  return out;
}
async function sierraDockFullChecks(page) {
  const out = await sierraFullScreenChecks(page, "a send expands the dock");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  out.push(await page.evaluate(() => {
    const w = document.querySelector("#cb-assistant-mount > .cplchat");
    return {
      name: "Escape takes her back to the tab, the conversation with her",
      ok: !document.querySelector(".cplchat-full") && !!w && w.querySelectorAll(".cplchat-msg").length === 12 &&
        !document.querySelector("body > [inert]") && document.activeElement === w.querySelector(".cplchat-dock-btn"),
      detail: (w ? w.querySelectorAll(".cplchat-msg").length + " turns in the tab" : "not in the tab") +
        ", focus on " + (document.activeElement && document.activeElement.className),
    };
  }));
  return out;
}
async function sierraCobiFullChecks(page) {
  const out = await sierraFullScreenChecks(page, "open() puts her over the tab");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  out.push(await page.evaluate(() => {
    const host = document.getElementById("cplchat-cobi");
    const w = host && host.querySelector(".cplchat");
    return {
      name: "Escape closes her into her hidden host, the conversation kept for the next open",
      ok: !document.querySelector(".cplchat-full") && !!host && host.hidden && !!w &&
        w.querySelectorAll(".cplchat-msg").length === 12 && !document.querySelector("body > [inert]") &&
        getComputedStyle(document.documentElement).overflowY !== "hidden",
      detail: (w ? w.querySelectorAll(".cplchat-msg").length + " turns kept" : "no box in the host") +
        ", host hidden=" + !!(host && host.hidden),
    };
  }));
  return out;
}

async function seedProgress(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "program-requirements") location.hash = "program-requirements"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => {
    const M = window.CPL_PROGRAM_REQUIREMENTS;
    return M && !M._state.loading && M._state.progress;
  }, null, { timeout: 60000 });
  await page.evaluate(() => {
    const M = window.CPL_PROGRAM_REQUIREMENTS, S = M._state;
    const reg = [];
    for (let i = 0; i < 118; i++) {
      const maps = i < 26, open = i < 2, refused = i >= 2 && i < 19;
      reg.push({ college: open ? ["Irvine Valley College", "Santa Monica College"][i] : i === 2 ? "Cerritos College" : "College " + i,
        catalog_url: "https://catalog.example/" + i, catalog_year: i < 94 ? "2026-2027" : "2025-2026",
        sequence_source: maps ? (i % 2 ? "ppm" : "program_map_page") : "none_found",
        sequence_host: maps ? "maps.example" : null, sequence_access: open ? "open" : refused ? "refused" : maps ? "not_read" : null,
        census_checked_at: "2026-10-04T15:38:14Z",
        procedure: i === 1 ? { v: 1 } : i === 2 ? { v: 4 } : null });
    }
    /* The 2026-10-18 shape (S415): every record in the index, 32 with a check on file, the
       rest passing or failing the machine checks, a few on programs COCI does not list as
       active; COCI's active programs by key; the display build read live. */
    const recs = [], keys = {};
    for (let i = 0; i < 400; i++) {
      const college = i < 20 ? ["Cerritos College", "San Diego Miramar College", "Mt. San Antonio College",
        "Riverside City College", "West Los Angeles College"][i % 5] : "College " + (i % 114);
      const fail = i % 9 === 4, units = i % 18 === 4;
      const r = { college: college, control_number: String(40000 + i), program_title: "Program " + i,
        checked: i < 32, checked_at: i < 32 ? "2026-10-04T10:22:45Z" : null,
        checks: { coverage: !(fail && !units), invented: true, arithmetic: units ? "unequal" : "equal" },
        display: { build: "48cb66f19cff", built: "2026-10-18" }, record: { program: { outcomes: ["Outcome " + i] } } };
      recs.push(r);
      if (i % 12 !== 11) keys[college + "|" + r.control_number] = 1;
    }
    const addenda = [];
    for (let i = 0; i < 79; i++) addenda.push({ college: "College " + (i % 52), status: i < 8 ? "read" : "listed" });
    S.registry = reg; S.records = recs; S.error = null;
    S.progress = { addenda: addenda, active: 20282, activeKeys: keys,
      build: { build: "48cb66f19cff", built: "2026-10-18", unbuilt: 0 },
      queue: S.progress.queue, errors: S.progress.errors || {}, readAt: new Date() };
    S.view = "progress";
    M._render();
  });
  /* The opened page (S558): commons_page.js arrives on the first render, then the tab draws again; open Details so
     the dash under it is measured too. */
  await page.waitForSelector("#program-requirements-root nav[aria-label^='Common Programs']", { timeout: 30000 });
  await page.evaluate(() => {
    const d = document.querySelector('#program-requirements-root details[data-sec="progress:details"]');
    if (d) d.open = true;
  });
  await page.waitForTimeout(300);
}

// The Program Requirements List (2026-11-01, the Catalog Commons' shared List): every active program in COCI from the
// real coci_programs_data.js the origin serves, a record seeded on four of every five (some failing a check), the live
// college names from COCI's short ones, and the Record drawer of the first failing row open, so the table, the filter
// words, the lede and the drawer are measured. The sweep aborts the Supabase reads, so the seed hands the tab the index.
async function seedPrList(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "program-requirements/list") location.hash = "program-requirements/list"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => {
    const M = window.CPL_PROGRAM_REQUIREMENTS;
    return M && !M._state.loading && M._state.progress;
  }, null, { timeout: 60000 });
  /* The tables' reads failed off the origin, so the tab drew its error; clear it, and the List loads its engine
     and COCI's list. */
  await page.evaluate(() => {
    const M = window.CPL_PROGRAM_REQUIREMENTS, S = M._state;
    S.registry = []; S.records = []; S.error = null; S.view = "list";
    M._render();
  });
  await page.waitForFunction(() => window.CPL_COCI_PROGRAMS && window.CPL_COMMONS_LIST, null, { timeout: 60000 });
  await page.evaluate(() => {
    const M = window.CPL_PROGRAM_REQUIREMENTS, S = M._state, D = window.CPL_COCI_PROGRAMS;
    const act = D.statuses.indexOf("Active"), recs = [], at = {};
    let i = 0;
    D.rows.forEach((r) => {
      if (r[6] !== act) return;
      const college = String(D.colleges[r[0]] || "").replace(/\b\w+/g, (w) => w.charAt(0) + w.slice(1).toLowerCase()) + " College";
      at[r[1]] = college;
      if (++i % 5 === 0) return;
      recs.push({ college: college, control_number: r[1], program_title: r[2], checked: i % 50 === 1,
        checks: { coverage: i % 7 !== 0, invented: i % 31 !== 0, arithmetic: i % 9 === 0 ? "unequal" : i % 13 === 0 ? "incomplete" : "equal" },
        display: { counts: { here: i % 4 } }, _light: true });
    });
    // The first record full, so its side panel draws its courses table (the List norms' panel, 2026-11-04).
    Object.assign(recs[0], { _light: false, measure: "units", total_min: 18, total_max: 18, catalog_year: "2026-2027",
      record: { blocks: [{ name: "Required core", rule: "all", courses: [{ code: "WELD 101", units: 4 }, { code: "WELD 102", units: 4, alternatives: [{ code: "WELD 103" }] }] },
        { name: "Electives", rule: "choose_units", min: 6, courses: [{ code: "WELD 201", units: 3 }, { code: "MATH 105", units: 3 }] }] },
      display: { counts: { here: 1 }, courses: { "WELD 101": { title: "Introduction to Welding", here: { exhibits_n: 4 } }, "WELD 102": { title: "Arc Welding" },
        "WELD 201": { title: "Pipe Welding" }, "MATH 105": { title: "Shop Math" } } } });
    window.__prPanelKey = recs[0].control_number;
    S.registry = [{ college: "Cerritos College", catalog_url: "https://catalog.example/", catalog_year: "2026-2027" }];
    S.records = recs; S.error = null;
    S.progress = Object.assign({}, S.progress, { active: i, activeKeys: {}, activeCollege: at, errors: {} });
    S.view = "list";
    M._render();
  });
  await page.waitForSelector("#program-requirements-root .prl-table tbody tr", { timeout: 60000 });
  // First Light's greeting opens 650 ms after load and would cover the List: mark the day seen and close it if it is up.
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.evaluate(() => {
    const row = Array.from(document.querySelectorAll("#program-requirements-root .prl-table tbody tr")).find((tr) => /Fails/.test(tr.textContent));
    const b = row && Array.from(row.querySelectorAll("button.prl-open")).find((x) => /^Record:/.test(x.getAttribute("aria-label") || ""));
    if (b) b.click();
  });
  await page.waitForSelector("#program-requirements-root .prl-drawer", { timeout: 10000 });
  // The line, its folded summary and the full record's side panel, its fold open.
  await page.waitForFunction(() => document.querySelector("#prl-fold #prl-pg-attention") || document.querySelector("#prl-fold [role=alert]"), null, { timeout: 60000 });
  await page.evaluate(() => {
    const L = window.CPL_PROGRAM_REQUIREMENTS._state.ls; L.panel = window.__prPanelKey; L.open = null;
    window.CPL_PROGRAM_REQUIREMENTS._render();
  });
  await page.waitForSelector("#prl-panel #prl-pn-courses", { timeout: 10000 });
  await page.evaluate(() => { document.querySelectorAll("#prl-panel details.prl-pn-fold").forEach((d) => { d.open = true; }); });
  await page.evaluate(() => {
    const row = Array.from(document.querySelectorAll("#program-requirements-root .prl-table tbody tr")).find((tr) => /Fails/.test(tr.textContent));
    const b = row && Array.from(row.querySelectorAll("button.prl-open")).find((x) => /^Record:/.test(x.getAttribute("aria-label") || ""));
    if (b) b.click();
  });
  await page.waitForSelector("#program-requirements-root .prl-drawer", { timeout: 10000 });
  await page.waitForTimeout(300);
}

// Seeds a record as a signed-in reviewer reads it side by side (S347, Sheet 51 card 1; Program records, which drew the
// same card, retired into the List, SkyLoquat 2026-11-04): flags on the whole record and on a block, its blocks open, and the
// verdict box with its Needs a fix note open, so every surface the flags and the verdict paint is measured.
async function seedRecords(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "program-requirements") location.hash = "program-requirements"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => {
    const M = window.CPL_PROGRAM_REQUIREMENTS;
    return M && !M._state.loading && M._state.progress;
  }, null, { timeout: 60000 });
  await page.evaluate(() => {
    const M = window.CPL_PROGRAM_REQUIREMENTS, S = M._state;
    const art = {
      college: "Irvine Valley College", control_number: "10265", program_title: "Art", award: "A.A. Degree",
      catalog_year: "2026-2027", source_url: "https://example.org/art", measure: "units", total_min: 27, total_max: 27,
      checked: false, requirements_fp: "fp-art",
      checks: { coverage: true, invented: true, arithmetic: "equal", reviewer: { by: "Sam", verdict: null } },
      record: { program: { measure: "units" }, blocks: [
        { name: "Choose 6 units", rule: "choose_units", minimum: 6, courses: [
          { code: "ARTH 4", units: 3, alternatives: [], catalog_addition: true },
          { code: "ARTH 27", units: null, alternatives: [] }].concat(Array.from({ length: 16 }, (_, i) => ({ code: "ARTH " + (60 + i), units: 3, alternatives: [] }))) }] },   /* past 16, so a phone folds it */
      /* S360: the COCI status chip, COCI's units and a kept unit difference (Sam's rules 1-3) */
      display: { build: "2360b83e8100", built: "2026-10-06", checks: { coverage: { listed: 23, placed: 21 }, additions: 4, arithmetic: "unequal",
        units_differ: { blocks: [25.5, 25.5], printed: [26.5, 26.5] } },
        counts: { here: 1, courses: 2 }, figure: {},
        courses: {
          "ARTH 4": { title: "Art History Survey", ids: [{ kind: "C-ID", id: "ARTH 110", title: "Survey of Western Art from Prehistory through the Middle Ages" },
            { kind: "M-ID", id: "ARTH M1001", title: "Art History: Prehistoric to Gothic" }],
            here: { recs: 1, credentials_n: 1, exhibits_n: 2, untitled_n: 1, exhibits: [{ exhibit: "MAPCX-AP-1-001", title: "AP Art History",
              credential: "AP Art History", type: "Credit By Exam", recs: ["3 units in Art History"] }] },
            adopt: { credentials_n: 1, colleges_n: 1, credentials: [{ credential: "CLEP Humanities", colleges: ["Saddleback College"] }] },
            coci: { status: "Inactive", program_ccn: "CCC000520884", current_ccn: "CCC000607187" } },
          "ARTH 27": { title: "Art of the Americas", units_from_state_file: 3, identity: { kind: "CCR", id: "ARTH M1027", title: "Art of the Americas" } } },
        gaps: [
          { kind: "Catalog and state file differ", owner: "college", text: "The state's Program Course File lists ARTH C1100; the reader found it not in the text." },
          { kind: "Check not met", owner: "procedure", text: "The blocks add to 25.5 units; the catalog prints 26.5 units." },
          { kind: "Catalog and state file differ", owner: "college", text: "The catalog prints ARTH 4 for this program; the state's Program Course File does not list it." },
          { kind: "Reader's note", owner: "procedure", text: "No program learning outcomes are printed in the text." }] }
    };
    S.registry = [{ college: "Irvine Valley College", catalog_platform: "curriqunet", catalog_year: "2026-2027" }];
    S.records = [];
    S.review = { email: "reviewer@example.org", records: [art], verdicts: [], error: null };
    S.error = null;
    S.view = "list";
    M._render();
    /* First Light's greeting would cover the record; close it, as the other seeds do. */
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    M.openSplit(art);
    const fix = document.querySelector(".prh-split .prh-verdict button[aria-expanded]");
    if (fix) fix.click();
  });
  await page.waitForTimeout(300);
}

// Seeds the exhibits view over the signed-in record (S355, Sam 2026-10-10: "a click drill down
// to pop up an exhibits view"): the dialog, its list, the leads, the page behind inert.
async function seedExhibits(page, theme) {
  await seedRecords(page, theme);
  await page.evaluate(() => {
    const b = document.querySelector(".prh-split button.prh-cplbtn");
    if (b) b.click();
  });
  await page.waitForTimeout(300);
}

/* The Exhibits tab's Rules view with the Teach a rule form (Commons retirement, item 11), opened by its address. */
async function seedExhibitsRules(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "exhibits/rules") location.hash = "exhibits/rules"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#exhibits-root #exh-teach", { timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

/* The Exhibits tab's Requests view (SkyLoop, 2026-11-06): the public's asks to prioritize a credential, one line per
   credential. The rows read behind the team phrase, which the sweep does not hold, so the read is answered here with
   three rows (two credentials), and the table, its region and the counts are measured. */
async function seedExhibitsRequests(page, theme) {
  await page.route("**/rest/v1/credential_priority_requests*", (route) => route.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify([
      { credential: "CompTIA Security+", issuer: "CompTIA", college: "Norco College", email: "a@example.edu", note: null, source: "catalog", status: "new", created_at: "2026-11-06T17:00:00Z" },
      { credential: "CompTIA Security+", issuer: "CompTIA", college: null, email: null, note: null, source: "catalog", status: "noted", created_at: "2026-11-05T09:00:00Z" },
      { credential: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", college: null, email: null, note: null, source: "catalog", status: "new", created_at: "2026-11-06T12:00:00Z" },
      // A faculty review, sent with a request (Sam, 2026-12-31): its own list above the requests.
      { credential: "Certified Welder (CW)", issuer: "American Welding Society", college: "Fresno City College", email: "b@example.edu", source: "catalog", status: "new", created_at: "2026-12-31T17:00:00Z",
        note: "Faculty review\nLink: library/adopt/?credential=Certified%20Welder%20(CW)&college=Fresno%20City%20College&review=WELD%20M1015&met=a1b2.c3d4&units=3\nCertified Welder (CW), American Welding Society\nCourse: WELD 3A Advanced Shielded Metal Arc Welding, Fresno City College (common course WELD M1015)\nMatch: 33\n2 of 10 outcomes met, 3 units\nMet\n- Produce a sound weld.\n- Fit and tack a joint." }]) }));
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "exhibits/requests") location.hash = "exhibits/requests"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => Array.prototype.some.call(document.querySelectorAll("#exhibits-root .exh-views button"),
    (x) => x.textContent.indexOf("Requests") === 0) || document.querySelector("#exhibits-root .exh-views [aria-current='page']"), null, { timeout: 60000 });
  await page.evaluate(() => {
    const b = Array.prototype.filter.call(document.querySelectorAll("#exhibits-root .exh-views button"),
      (x) => x.textContent.indexOf("Requests") === 0)[0];
    if (b) b.click();
  });
  await page.waitForFunction(() => document.querySelector("#exhibits-root .exh-pq tbody tr") || document.querySelector("#exhibits-root .exh-empty"), null, { timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

/* The Exhibits tab's CPL-AI recommendations view (SkyLantern, 2026-11-06): the hosted snapshot read from the repo, one
   certification open (ASE A4), its pairs one line each, the first pair's report open with its domain table, so the
   list box, the tier words, the college picker, the report and its evidence table are measured. */
async function seedExhibitsCplAi(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "exhibits/cpl-ai/ase4") location.hash = "exhibits/cpl-ai/ase4"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => document.querySelector("#exh-cplai #cai-pairs-wrap tbody tr button") || document.querySelector("#exh-cplai .exh-empty"), null, { timeout: 90000 });
  await page.evaluate(() => { const b = document.querySelector("#exh-cplai #cai-pairs-wrap tbody tr button"); if (b) b.click(); });
  await page.waitForFunction(() => document.querySelector("#exh-cplai .cai-report") || document.querySelector("#exh-cplai .exh-empty"), null, { timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// Seeds the List with its first filter open (S391 UI pass; the dropdowns moved from Program records to the List, SkyLoquat 2026-11-04):
// the dropdowns of PR 2121 (Sam, 2026-10-14) open a list of checkboxes no other target paints.
async function seedFilterOpen(page, theme) {
  await seedPrList(page, theme);
  await page.evaluate(() => {
    const b = document.querySelector("#program-requirements-root .prl-scope .prh-dd-btn");
    if (b) b.click();
  });
  await page.waitForTimeout(300);
}

// Seeds the side by side view (S355, Sam 2026-10-09: "show a split view like this on the
// Prog Rev tab so I don't have to do it manually"): the signed-in record above, opened
// beside its catalog page, so the bar, the frame's pane and the record pane are measured
// with the page behind inert. The frame's request leaves the origin and is aborted, which
// is fine: what is measured is ours. The record's seed opens it (Program records retired, SkyLoquat 2026-11-04).
async function seedSplit(page, theme) {
  await seedRecords(page, theme);
}

// Exhibit Adoption's table and matrix (S409): the tab opens on Credentials, so
// its other two views were never measured. The seed presses the view's own
// switch (a script click, so :focus-visible still behaves as for a keyboard).
async function seedExhibitView(page, theme, view) {
  await page.evaluate((th) => { if (th === "dark" && window.CPL_THEME) window.CPL_THEME.set("dark"); }, theme);
  await page.evaluate((v) => {
    const b = document.querySelector('.sw-subtab[data-view="' + v + '"]');
    if (b) b.click();
  }, view);
  await page.waitForTimeout(view === "matrix" ? 1500 : 400);
}

// The Courses List (S542, the Catalog Commons' shared List in COCI Lookup): every local course from the real
// coci_lookup_data.js and unified_courses_members.js the origin serves (141,738 rows), banded by M-ID, with the first
// band's Identities drawer open, so the table, the bands, the chips, the filter words, the lede and a drawer are measured.
async function seedCociList(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "coci-lookup") location.hash = "coci-lookup"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#coci-lookup-root .ccl-table tbody tr.ccl-band", { timeout: 180000 });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.evaluate(() => {
    const band = Array.from(document.querySelectorAll("#coci-lookup-root .ccl-table tbody tr")).find((tr) => tr.classList.contains("ccl-band") && tr.querySelector("a"));
    let row = band && band.nextElementSibling;
    while (row && row.classList.contains("ccl-band")) row = row.nextElementSibling;
    // The line, its folded summary and the side panel of the first course in a band (2026-11-04), its fold open.
    const t = row && row.querySelector("td.ccl-title button.ccl-open");
    if (t) t.click();
  });
  await page.waitForFunction(() => document.querySelector("#ccl-fold #ccl-pg-attention") || document.querySelector("#ccl-fold [role=alert]"), null, { timeout: 60000 });
  await page.waitForSelector("#ccl-panel #ccl-pn-members", { timeout: 10000 });
  // The common course's card (SkyJujube, 2026-11-04): the reference's file arrives, then its sign-in fold opens, so the
  // card's facts and the sign-in box are measured.
  await page.waitForFunction(() => document.querySelector("#ccl-panel .ccl-cc-name") || /did not arrive|is not among/.test((document.getElementById("ccl-panel") || {}).textContent || ""), null, { timeout: 120000 });
  await page.evaluate(() => { document.querySelectorAll("#ccl-panel details.ccl-pn-fold, #ccl-panel details.ccl-cc-fold").forEach((d) => { d.open = true; d.dispatchEvent(new Event("toggle")); }); });
  // The card's Evidence fold (S819), open: the content remint dry run's file arrives, or the fold says the course is
  // outside the run, so its bars, source lines and receipts are measured.
  await page.evaluate(() => { const d = document.querySelector("#ccl-panel details.ccl-ev"); if (d) d.open = true; });
  await page.waitForFunction(() => !document.querySelector("#ccl-panel details.ccl-ev") || !/Reading the evidence file/.test(document.querySelector("#ccl-panel details.ccl-ev").textContent), null, { timeout: 60000 });
  await page.evaluate(() => {
    const band = Array.from(document.querySelectorAll("#coci-lookup-root .ccl-table tbody tr")).find((tr) => tr.classList.contains("ccl-band") && tr.querySelector("a"));
    let row = band && band.nextElementSibling;
    while (row && row.classList.contains("ccl-band")) row = row.nextElementSibling;
    const b = row && Array.from(row.querySelectorAll("button.ccl-open")).find((x) => /^Identities/.test(x.getAttribute("aria-label") || ""));
    if (b) b.click();
  });
  await page.waitForSelector("#coci-lookup-root .ccl-drawer", { timeout: 10000 });
  await page.waitForTimeout(300);
}

// College Collections as a visitor meets it at #commons, signed out: every card's numbers open, the Phase 1 details open, and AI Assist
// on every list, with the lock where the list goes (CC step 8, 2026-12-25).
async function seedCommonsHome(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "commons") location.hash = "commons"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#commons-root #ccol-refresh", { state: "attached", timeout: 60000 });
  await page.waitForSelector("#commons-root #ccol-phase-more", { state: "attached", timeout: 60000 });
  await page.evaluate(() => ["#ccol-ai-open", "#ccol-keys-all", "#ccol-phase-more"].forEach((q) => document.querySelector("#commons-root " + q).click()));
  await page.evaluate(() => { const all = document.querySelector("#ccol-ai-scope"); if (all) { all.value = ""; all.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForSelector("#commons-root #ccol-ai [data-prompt]", { state: "attached", timeout: 60000 });
  await page.waitForTimeout(400);
}

// College Collections' own words (Sam, 2026-12-26): the Vision Statement open over the page, and a card's line shown by the keyboard as a hover shows it.
async function seedCommonsWords(page, theme, vision) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "commons") location.hash = "commons"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#commons-root #ccol-vision-open", { state: "attached", timeout: 60000 });
  await page.waitForTimeout(500);
  if (vision) { await page.evaluate(() => document.querySelector("#ccol-vision-open").click()); await page.waitForSelector("#ccol-vision[open]", { timeout: 30000 }); }
  else await page.evaluate(() => { const b = document.querySelector("#ccol-tab-courses"); b.focus(); b.closest("li").dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); });
  await page.waitForTimeout(900);
}

// The drawing behind the header word Procedures (Sam, 2026-12-26), with a lower panel open.
async function seedCommonsHow(page, theme) {
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => { const to = "commons/lists/procedures"; if (location.hash.replace(/^#/, "") !== to) location.hash = to; });
  await page.waitForSelector("#commons-how[open]", { timeout: 60000 });
  await page.evaluate(() => document.getElementById("how-b-security").click());
  await page.waitForTimeout(900);
}

// The slides of College Collections (Sam, 2026-12-26), each at its address: one of every kind of slide is measured.
async function seedCommonsSlides(page, theme, word, title) {
  if (word === "pathway") {   /* its file is built at publish, so it is built here, and the deck opened afresh on it */
    const out = require("path").join(require("os").tmpdir(), "deck_example_" + process.pid + ".json");
    require("child_process").execFileSync("python3", ["kb/_build_deck_example.py", "--out", out], { cwd: __dirname });
    await page.route("**/kb/status/deck_example.json*", (r) => r.fulfill({ contentType: "application/json", body: require("fs").readFileSync(out, "utf8") }));
  }
  if (word === "bridge" || word === "lifecycle" || word === "review") {   /* the three slides read the one file */
    const out = require("path").join(require("os").tmpdir(), "deck_bridge_" + process.pid + ".json");
    require("child_process").execFileSync("python3", ["kb/_build_deck_bridge.py", "--out", out], { cwd: __dirname });
    await page.route("**/kb/status/deck_bridge.json*", (r) => r.fulfill({ contentType: "application/json", body: require("fs").readFileSync(out, "utf8") }));
  }
  /* the counts are built at publish too: the ones the deck's own test reads stand in for them */
  await page.route("**/kb/status/deck_numbers.json*", (r) => r.fulfill({ contentType: "application/json", body: require("fs").readFileSync(require("path").join(__dirname, "tests", "fixtures", "deck_numbers.json"), "utf8") }));
  /* the address opened the deck before those files were in place: leave it, and come back to it */
  await page.evaluate(() => { location.hash = "commons"; }); await page.waitForTimeout(300);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate((v) => { const to = "commons/lists/slides" + v; if (location.hash.replace(/^#/, "") !== to) location.hash = to; }, word === "cover" ? "" : "/" + word);
  /* the title is waited for, so a slide that moved or changed fails out loud */
  await page.waitForFunction((t) => { const h = document.querySelector("#commons-deck[open] h3"); return !!h && h.textContent === t; }, title, { timeout: 60000 });
  await page.waitForTimeout(900);
}

// The database schema is a slide a reader presses (Sam, 2026-12-27): a key is pressed, so its lit tables are measured too. This one lights a planned
// table and leaves two others unlit.
async function seedCommonsSchema(page, theme) {
  await seedCommonsSlides(page, theme, "schema", "Database schema");
  await page.evaluate(() => document.querySelector('#commons-deck .how-key[data-k="mid"]').click());
  await page.waitForTimeout(300);
}

// The Collect bar open at its Outlines tab (Sam, 2026-12-02, 3:30 PM PT), reached by its address as a reload lands.
async function seedCommonsBar(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "commons/bar/outlines") location.hash = "commons/bar/outlines"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#cmf-cview[data-open='true'] #cmf-cview-outlines:not([hidden])", { state: "attached", timeout: 60000 });
  await page.waitForTimeout(300);
}

// Gather in the Collect bar's More tab (retirement item 15), on the words of a real gather, so both of its tables draw.
async function seedGather(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "commons/bar/more/gather?w=adapt") location.hash = "commons/bar/more/gather?w=adapt"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => document.querySelectorAll("#cmf-cview .cg-wrap tbody tr").length > 20, null, { timeout: 120000 });
  await page.waitForTimeout(400);
}

// An ASE certification's credit at every college, in the Credentials list's sidebar (Wave 2 item 8 folded #commons/ase in).
// The keyboard and reflow passes open the bare file, so the seed names the address itself.
async function seedCommonsAse(page, theme) {
  await page.evaluate(() => { try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) {} window.dispatchEvent(new Event("cpl-team-pass-unlocked")); });
  await page.evaluate(() => { if (!/^commons\/lists\/credentials/.test(location.hash.replace(/^#/, ""))) location.hash = "commons/lists/credentials/" + encodeURIComponent("ASE A5: Brakes"); });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector(/Service%20Excellence/.test(page.url()) ? "#commons-root .ccol-side-h" : "#commons-root .cas-gaps", { state: "attached", timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// The Common CRs list (Wave 2 PR 9): the queue that was the Common CR Reference, on No rule or decision.
async function seedCommonsCrs(page, theme) {
  await page.evaluate(() => { try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) {} window.dispatchEvent(new Event("cpl-team-pass-unlocked")); });
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "commons/lists/crs/open") location.hash = "commons/lists/crs/open"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#commons-root .ccol-table tbody tr", { timeout: 90000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// The Exhibits list's two save queues (Wave 3 item 11): a signed-in reviewer on Waiting for a title, or Another look, with
// Curate open. The two nightly files and the reviewer's saved rows are answered here, so the pass measures the save
// controls whatever tonight's files hold. The seed presses no save.
async function seedCommonsExhibits(page, theme, where) {
  const CCC = "California Community Colleges";
  const json = (body) => (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  await page.route("**/rest/v1/kb_curation*", json([]));
  await page.route("**/kb/exhibits_review.json*", json({ schema: 1, written_at: "2026-12-23T06:21:00Z", colleges: ["Las Positas College", "Hartnell College"], issuers: [CCC, "CompTIA"],
    steps: { "Wording check": 2 }, held: [
      { raw: "Industry Training Evidence for CNT 7285", step: "Wording check", why: "the classifier's title has a course code left in", colleges: [0],
        title: "CompTIA Cloud+", issuer: "CompTIA", from: "the classifier", ids: ["MAPICI-IFC7-1-001"], art: [0], could: [], basis: "", same: false },
      { raw: "Noncredit Course for ESL 501", step: "Wording check", why: "the classifier's title has a course code left in", colleges: [1],
        title: "English as a Second Language", issuer: CCC, from: "the classifier", ids: ["MAPCXS-ESL5-1-001"], art: [1], could: [], basis: "", same: false }] }));
  await page.route("**/kb/exhibits_related.json*", json({ schema: 1, generated_at: "2026-12-23T07:52:00Z", titles: [], families: {}, rule: { words: "The official name first", date: "2026-11-11" },
    batches: [{ id: "ase", format: "<Official cert name> (ASE <code>)", rows: [
      { current: "Military Tactical Wheeled Vehicle: Chassis (ASE MIL4)", proposed: "Military Tactical Wheeled Vehicle – Chassis (ASE MIL4)", kind_label: "Not the official name",
        why: "ASE MIL4's official name is Military Tactical Wheeled Vehicle – Chassis", issuer: "National Institute for Automotive Service Excellence (ASE)", locals: 1, adopted: 1 },
      { current: "ASE A1: Engine Repair", proposed: "", kind_label: "More than one test", why: "names more than one test", issuer: "National Institute for Automotive Service Excellence (ASE)", locals: 14, adopted: 27 }] }] }));
  await page.route("**/kb/exhibits_sweep.json*", json({ schema: 1, generated_at: "2026-12-23T07:52:00Z", rules: [{ id: "ase", label: "ASE", tip: "An automotive exhibit named for an ASE test." }], counts: { ase: 1 },
    cards: [{ id: "c-p1", rules: ["ase"], current: "Automotive Technology (ASE P1 Medium-Heavy Truck Parts Specialist certification)",
      proposed: "Medium/Heavy Truck Parts Specialist (ASE P1)", why: ["ASE P1's official name is Medium/Heavy Truck Parts Specialist"], issuer: CCC,
      locals: [{ raw: "Noncredit for AUTO P1", colleges: [], course: "", credit: "" }],
      proposed_exists: false, proposed_locals: 0, proposed_issuer: "", current_locals: 1, moves_all: true }] }));
  await page.evaluate(() => {
    try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) { /* storage blocked */ }
    const S = window.CPL_SESSION, s = { access_token: "seed", email: "reviewer@example.org", expires_at: 4102444800 };
    if (S) { S.get = () => s; S.isFresh = () => true; S.ensureFresh = () => Promise.resolve(s); }
    window.dispatchEvent(new Event("cpl-team-pass-unlocked"));
  });
  const hash = "commons/lists/exhibits/" + where;
  await page.evaluate((h) => { if (location.hash.replace(/^#/, "") !== h) location.hash = h; }, hash);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#commons-root .ccol-table tbody tr", { timeout: 90000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const c = document.querySelector("#commons-root .ccol-curate");
    if (c) c.click();
  });
  await page.waitForFunction(() => Array.prototype.some.call(document.querySelectorAll("#commons-root .ccol-side button"),
    (b) => b.textContent.trim() === "Use proposed title"), null, { timeout: 60000 });
  await page.waitForTimeout(500);
}

// The Exhibits list at one CPL type (Sam, 2026-12-26): the chips on every title and, with a two-path title chosen, in its details header.
async function seedCommonsListsPaths(page, theme) {
  await seedCommonsLists(page, theme);
  await page.evaluate(() => { if (location.hash !== "#commons/lists/exhibits/path/ic") location.hash = "commons/lists/exhibits/path/ic"; });
  await page.waitForSelector("#commons-root .ccol-table .ccol-chip", { state: "attached", timeout: 60000 });
  await page.evaluate(() => {
    const r = Array.prototype.filter.call(document.querySelectorAll("#commons-root .ccol-table tbody tr"), (t) => t.querySelectorAll(".ccol-chip").length > 1)[0];
    if (r) r.querySelector(".ccol-item-btn").click();
  });
  await page.waitForSelector("#commons-root .ccol-side-chips .ccol-chip", { state: "attached", timeout: 20000 });
  await page.waitForTimeout(400);
}

// The Courses list's Details card (Sam, 2026-12-22): Courses saves nothing from the page, so a phrase reader sees AI
// Assist leading the card, the filled Chancellor's Office blue button; measured light and dark.
async function seedCommonsListsAssist(page, theme) {
  await page.evaluate(() => { try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) {} window.dispatchEvent(new Event("cpl-team-pass-unlocked")); });
  await page.evaluate(() => { if (!/^commons\/lists\/courses/.test(location.hash.replace(/^#/, ""))) location.hash = "commons/lists/courses"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#commons-root .ccol-side .ccol-assist", { state: "attached", timeout: 90000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// Learning partner offerings (CAEP), the read-only list with its own filter words, on Credential matched so the
// confidence bars are drawn.
async function seedCommonsOfferings(page, theme, at) {
  await page.evaluate(() => { try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) {} window.dispatchEvent(new Event("cpl-team-pass-unlocked")); });
  await page.evaluate((to) => { if (location.hash.replace(/^#/, "") !== to) location.hash = to; }, at || "commons/lists/offerings/credential");
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#commons-root .ccol-table tbody tr", { timeout: 90000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// The canonical lists (#commons/lists, P0.3 of the Commons views retirement plan): behind the team phrase, the Subjects
// list with its Curate panel open, where a phrase-only reader is told a save needs the magic link.
async function seedCommonsLists(page, theme) {
  await page.evaluate(() => { try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) {} window.dispatchEvent(new Event("cpl-team-pass-unlocked")); });
  await page.evaluate(() => { if (!/^commons\/lists/.test(location.hash.replace(/^#/, ""))) location.hash = "commons/lists/subjects"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#commons-root .ccol-table", { state: "attached", timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const c = document.querySelector("#commons-root .ccol-curate");
    if (c) c.click();
  });
  await page.waitForSelector("#commons-root .ccol-side", { state: "attached", timeout: 60000 });
  await page.waitForTimeout(300);
}

// The SLO card and the PLO card (Sam, 2026-12-26), each with its two tabs: their rows are read live, so a few stand in here,
// and the first one is opened for its details. The program opened holds a department's list, so the line that says so (S880) is there.
async function seedCommonsOutcomes(page, theme, tab) {
  const slo = (id, code, title, said) => ({ id, college: "Example College", course_code: code, course_title: title, outcomes: said, source_url: "https://example.edu/catalog", source_kind: "catalog", kind: "slo", fingerprint: String(id) });
  const plo = (n, title, said) => ({ college: "Example College", program_title: title, award: "A.S. Degree", control_number: n, plos: said, record: { program: { outcomes: said } } });
  const rows = { course_outcomes: [slo(1, "WELD 100", "Welding Fundamentals", ["Identify the parts of a welding circuit.", "Lay a flat bead to a stated standard."]), slo(2, "ENGL C1000", "Academic Reading and Writing", ["Support a claim with evidence from a text."])],
    program_requirement_records: [plo("00001", "Welding Technology", ["Read a shop drawing and build the part it shows.", "Work safely in a shop."]), Object.assign(plo("00002", "Automotive Technology", ["Find and repair a fault in a brake system."]), { plo_flag: "outcomes_set_by_the_department" })] };
  // The unique lists' table, a statement of many courses first: its count's names and "Show more" both draw. A read of one statement's ids answers with them.
  const many = Array.from({ length: 130 }, (_, i) => slo(i + 1, "WELD " + (100 + i), "Welding Fundamentals", [])), first = (x) => (x.course_code ? [x.course_code, x.course_title, x.college] : [x.program_title, x.award, x.college]);
  const once = (kind, key, statement, L) => ({ kind, statement_key: key, statement, used_in: L.length, colleges: 1, first_names: L.slice(0, 8).map(first), used_ids: L.map((x) => (x.id ? x.id : [x.college, x.control_number])) });
  rows.outcome_statements = tab === "plos" ? [once("plo", "p1", "Work safely in a shop.", rows.program_requirement_records), once("plo", "p2", "Find and repair a fault in a brake system.", rows.program_requirement_records.slice(1))]
    : [once("slo", "s1", "Identify the parts of a welding circuit.", many), once("slo", "s2", "Support a claim with evidence from a text, and answer the strongest reading of the other side.", rows.course_outcomes.slice(1))];
  await page.route(/supabase\.co\/rest\/v1\/(course_outcomes|program_requirement_records|outcome_statements)/, (r) => { const named = /[?&]id=in\.\(([^)]*)/.exec(decodeURIComponent(r.request().url())), L = named ? many.filter((x) => named[1].split(",").includes(String(x.id))) : rows[/v1\/(\w+)/.exec(r.request().url())[1]], from = Number(/offset=(\d+)/.exec(r.request().url())?.[1] || (/^(\d+)-/.exec(r.request().headers().range || "") || [])[1] || 0);
    const out = from ? [] : L; return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "content-range", "content-range": (out.length ? "0-" + (out.length - 1) : "*") + "/" + L.length }, body: JSON.stringify(out) }); });
  await seedCommonsLists(page, theme);
  await page.evaluate((t) => { location.hash = "commons/lists/" + t; }, tab);
  await page.waitForFunction((t) => { const c = document.querySelector('#commons-root [data-part][aria-pressed="true"], #commons-root [data-part][aria-selected="true"], #commons-root [data-part].is-on'); return !!c && !!document.querySelector("#commons-root .ccol-table tbody tr td") && location.hash.indexOf(t) > 0; }, tab, { timeout: 60000 });
  await page.evaluate(() => { const r = document.querySelector("#commons-root .ccol-table tbody tr"); if (r) r.click(); });
  await page.waitForTimeout(900);
  if (tab === "slos" || tab === "plos") await page.evaluate(() => { const b = document.querySelector("#commons-root [data-count]"); if (b) b.focus({ preventScroll: true }); });   // the names on focus
}

// The canonical lists' own tools (Sam, 2026-12-24): every list's key numbers open and one list hidden, then the AI Assist
// panel with every item, its prompt and its folded section (Done and parked), or Arrange lists.
async function seedCommonsListsDesk(page, theme, which) {
  await seedCommonsLists(page, theme);
  await page.evaluate((w) => {
    const one = (s) => { const b = document.querySelector("#commons-root " + s); if (b) b.click(); };
    one("#ccol-keys-all"); one("#ccol-arrange"); one('[data-arr="ppm:hide"]');
    if (w === "ai") { one("#ccol-ai-open"); }
  }, which);
  await page.waitForTimeout(1500);
  if (which === "ai") await page.evaluate(() => ["#ccol-ai-all", "#ccol-ai-copy", "#ccol-ai-park-b"].forEach((s) => { const b = document.querySelector("#commons-root " + s); if (b) b.click(); }));
  await page.waitForTimeout(400);
}

// A Priority List job worked on its own list (College Collections, step 2): the list filtered to it, or its items beside the
// list, and with prompt the hand-off to the bot that owns it.
async function seedCommonsListsJob(page, theme, job, prompt) {
  await seedCommonsLists(page, theme);
  await page.evaluate((h) => { if (location.hash !== "#" + h) location.hash = h; }, "commons/lists/" + job);
  /* Opened at the job's address, the shared step's Curate takes the job's place and Show the job brings it back. */
  await page.waitForSelector("#commons-root #ccol-job-line", { state: "attached", timeout: 60000 });
  await page.evaluate(() => { const x = document.querySelector("#commons-root #ccol-job-show"); if (x) x.click(); });
  await page.waitForSelector("#commons-root #ccol-ai[data-job] [data-prompt]", { state: "attached", timeout: 60000 });
  if (prompt) await page.evaluate(() => document.querySelector("#commons-root #ccol-ai [data-prompt]").click());
  await page.waitForTimeout(800);
}

// A job that is a hand-over, with its box in the panel: a reviewer signed in the way seedHandover signs one in, and every part of
// the box open, so each field is measured. The job leaves the Priority List once every term report is in, so it is put back here.
async function seedCommonsListsHand(page, theme) {
  await page.route("**/kb/status/priority_items.json*", async (route) => {
    const r = await route.fetch(), j = await r.json();
    if (!j.items.some((i) => i.id === "terms")) j.items.push({ id: "terms", name: "Term reports: Spring 2026", pillar: "Collect", card: "courses-data", metric: "1 term wanted", n: 1, list: "sam", list_n: 1, to: "#commons/jobs/terms" });
    await route.fulfill({ response: r, json: j });
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await seedCommonsListsJob(page, theme, "courses/job/terms", false);
  await page.evaluate(() => {
    const s = { email: "seed@example.org", access_token: "seed", expires_at: Math.floor(Date.now() / 1000) + 3600 };
    window.CPL_SESSION.get = () => s; window.CPL_SESSION.isFresh = () => true; window.CPL_SESSION.ensureFresh = () => Promise.resolve(s);
    window.dispatchEvent(new Event("cpl-session-changed"));
  });
  await page.waitForSelector("#ccol-hand-terms .cho-drop", { state: "attached", timeout: 60000 });
  await page.evaluate(() => document.querySelectorAll("#ccol-hand-terms details").forEach((d) => { d.open = true; }));
  await page.waitForTimeout(500);
}

// The Phase 1 bar with its Details open (College Collections, step 3), over figures of its own: one line with no date, one day
// with no count and one day when the counting rule changed, so every wording is on the page at once.
async function seedCommonsListsPhase(page, theme) {
  const day = (i) => new Date(Date.UTC(2026, 10, 26 + i)).toISOString().slice(0, 10), days = (f) => Array.from({ length: 30 }, (_, i) => Object.assign({ day: day(i) }, f(i)));
  const line = (key, words, unit, n, of, eta) => ({ key, words, unit, n, of, left: of - n, done14: eta ? 696 : 0, p7: eta ? 2 : 0, need: eta ? 48 : null, eta });
  const phase1 = { census_at: "2026-12-25T08:20:00Z", collect_day: "2026-12-25", curate_day: "2026-12-25",
    lines: [line("programs", "Programs", "programs", 18693, 19803, "2027-01-17"), line("slos", "Courses with SLOs", "courses", 63987, 88735, "2027-01-08"),
      line("objectives", "Courses with objectives", "courses", 50617, 88735, "2027-04-06"), line("curate", "Items to curate, four lists", "items", 16797, 24992, null)],
    notes: { collect: "Set by program records: about 1,110 offered programs left at about 50 a day, the last 14 days' rate (696 collected, 5 added).", curate: "TBA: credit-recommendation wordings curated nothing in the last 7 days." },
    daily: { collect: days((i) => (i === 3 ? { n: 1182, change: "a counting rule" } : { n: i === 4 ? null : (i * 37) % 90 })), curate: days((i) => ({ n: (i * 53) % 700 })) } };
  await page.route("**/kb/status/priority_items.json*", async (route) => {
    const r = await route.fetch(), j = await r.json();
    await route.fulfill({ response: r, json: Object.assign(j, { phase1 }) });
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await seedCommonsLists(page, theme);
  await page.waitForSelector("#commons-root #ccol-phase-more", { state: "attached", timeout: 60000 });
  await page.evaluate(() => { document.querySelector("#commons-root #ccol-phase-more").click(); document.querySelector("#commons-root .ccol-phase-fold").open = true; });
  await page.waitForTimeout(500);
}

// The job round with its form open on a split (College Collections, step 4b). A stand-in reviewer session opens the buttons, and
// nothing is pressed that saves.
async function seedCommonsListsRound(page, theme, job) {
  /* All 130 misfiled courses were ruled on 2026-12-25 (#5497), so the round has no question left to draw. It opens here over a rulings file with
     none, and the page loads again, since it had read the real file. */
  if (job === "misfile") {
    await page.route("**/kb/reference/misfile_rulings.json*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ schema: 1, rulings: [] }) }));
    await page.reload({ waitUntil: "domcontentloaded" });
  }
  await seedCommonsListsJob(page, theme, ({ nosubj: "exhibits", codes: "subjects" }[job] || "courses") + "/job/" + job, false);
  await page.waitForSelector("#commons-root #ccol-round [aria-keyshortcuts=s]", { state: "attached", timeout: 60000 });
  await page.evaluate((theme) => {
    const S = window.CPL_SESSION, s = { email: "reviewer@example.org", access_token: "check" }, q = (x) => document.querySelector("#commons-root #ccol-round " + x);
    S.get = () => s; S.isFresh = () => true;
    const find = q("#ccol-find"); if (find) { find.value = "GSS"; find.form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }   /* a code looked up, with its way back */
    q("[aria-keyshortcuts=s]").click(); q("[aria-keyshortcuts=u]").click(); if (!q(".ccol-round-form")) q("[aria-keyshortcuts=c]").click();
    /* A split shows the most fields. A code's name box is checked in the light theme, and its subject list in the dark one. */
    const a = q("#ccol-round-answer"), to = !a ? "" : a.querySelector("[value=split]") ? "split" : theme !== "dark" && a.querySelector("[value=name]") ? "name" : "";
    if (to) { a.value = to; a.dispatchEvent(new Event("change", { bubbles: true })); }
  }, theme);
  await page.waitForSelector("#commons-root " + (job === "misfile" ? "#ccol-round-of-0" : "#ccol-round-why"), { state: "attached", timeout: 20000 });
  await page.waitForTimeout(400);
}

// Find and replace across the exhibit titles, with its changes on the screen. No saved title is read, so the change is the file's own.
async function seedCommonsListsReplace(page, theme) {
  await page.route("**/rest/v1/kb_curation*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await seedCommonsListsJob(page, theme, "exhibits/job/replace", false);
  await page.waitForSelector("#commons-root #ccol-swap-show", { state: "attached", timeout: 60000 });
  await page.evaluate(() => {
    const S = window.CPL_SESSION, s = { email: "reviewer@example.org", access_token: "check" }, q = (x) => document.querySelector("#commons-root " + x);
    S.get = () => s; S.isFresh = () => true;
    const type = (id, v) => { q(id).value = v; q(id).dispatchEvent(new Event("input", { bubbles: true })); };
    type("#ccol-swap-find", "Intro to "); type("#ccol-swap-rep", "Introduction to "); q("#ccol-swap-show").click();
  });
  await page.waitForSelector("#commons-root .ccol-swap-list li", { state: "attached", timeout: 30000 });
  await page.waitForTimeout(300);
}

// Credentials that learning partners teach: the filter on, one credential open with its programs listed.
async function seedCommonsListsTaught(page, theme) {
  await seedCommonsLists(page, theme);
  await page.evaluate(() => { if (location.hash !== "#commons/lists/credentials/taught") location.hash = "commons/lists/credentials/taught"; });
  const row = page.locator("#commons-root .ccol-item-btn", { hasText: "Certified Nursing Assistant (CNA)" }).first();
  await row.waitFor({ state: "attached", timeout: 60000 });
  await row.evaluate((b) => b.click());
  await page.waitForSelector("#commons-root .ccol-taught li", { state: "attached", timeout: 20000 });
}

// The Commons data dashboard (#3215, slice 1): opened by its address, as the Commons' first view links to it.
async function seedCommonsData(page, theme) {
  /* #collect opens College Data Collection in the CPL Commons bottom bar (Sam, 2026-12-04): the list is its Colleges tab. */
  await page.evaluate(() => { if (!/^(collect|commons\/bar\/colleges)/.test(location.hash.replace(/^#/, ""))) location.hash = "collect"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#cmn-over #cmf-cview-colleges #cdd-colleges", { state: "attached", timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// The Commons data dashboard, slice 3 (#3215): the data dictionary or the API checklist, opened by its address.
async function seedCommonsDataView(page, theme, view) {
  await page.evaluate((v) => { const h = "collect/" + (v === "pathways" ? "college/cerritos-college/pathways" : v); if (location.hash.replace(/^#/, "") !== h) location.hash = h; }, view);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector(view === "hunts" ? "#cmn-over #cmf-cview-sources:not([hidden])" : view === "dictionary" ? "#cmn-over #cdd-dict" : view === "districts" ? "#cmn-over #cdd-districts"
    : view === "slos" ? "#cmn-over #cdd-slos" : view === "outlines-blocked" ? "#cmn-over #cdd-cor" : view === "sharing" ? "#cmn-over #cdc-sw-view" : view === "integrations" ? "#cmn-over #cdc-in-view" : view === "eta" || view === "clock" ? "#cmn-over [data-eta-view]"
    : view === "pathways" ? "#cmn-over iframe[data-pathways-frame]" : "#cmn-over #cdd-apis", { state: "attached", timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// The Commons data dashboard, slice 2 (#3215): one college's row opened in place, or its side panel opened by the
// address (#collect/college/<slug>). The row is opened by its word, as a reader would.
async function seedCommonsDataOpen(page, theme, what) {
  // The reduced-motion and keyboard passes open the file bare, so the panel's address is set here too.
  if (what === "panel") await page.evaluate(() => { const h = "collect/college/san-jose-city-college"; if (location.hash.replace(/^#/, "") !== h) location.hash = h; });
  // S650: Copper Mountain's catalog pane, the one college whose displayed link is split from its capture root.
  if (what === "catalog") await page.evaluate(() => { const h = "collect/college/copper-mountain-college/catalog"; if (location.hash.replace(/^#/, "") !== h) location.hash = h; });
  await seedCommonsData(page, theme);
  if (what === "row") {
    await page.evaluate(() => {
      const all = Array.from(document.querySelectorAll("#cdd-colleges [data-expand]"));
      const pick = all.filter((b) => /San Jose City/.test(b.textContent))[0] || all[0];
      if (pick) pick.click();
    });
    await page.waitForSelector("#cdd-colleges tr.cdd-more", { state: "attached", timeout: 10000 });
  } else {
    await page.waitForSelector("#cdd-panel:not([hidden])", { state: "attached", timeout: 10000 });
  }
  await page.waitForTimeout(200);
}

// The noncredit category picker (nc_cip_picker.js) on CIP Codes > Review my programs. A signed-out sweep opens the course
// review and never draws it. The seed stands in a reviewer and an empty answer from the table,
// picks Mt. San Antonio, and opens one program's form, so the proposal and every field are measured.
async function seedNcPicker(page, theme) {
  await page.evaluate(() => { if (location.hash !== "#cip-crosswalk") location.hash = "cip-crosswalk"; });
  await page.route("**/rest/v1/nc_cip_category_decisions**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const s = { email: "seed@example.org" };
    if (window.CPL_SESSION) { window.CPL_SESSION.get = () => s; window.CPL_SESSION.ensureFresh = () => Promise.resolve(null); }
  });
  await page.waitForSelector("#cip-crosswalk-root .cipx-modetab", { state: "attached", timeout: 20000 });
  await page.evaluate(() => Array.from(document.querySelectorAll(".cipx-modetab")).find((b) => /Review my programs/.test(b.textContent)).click());
  await page.waitForFunction(() => window.CPL_NC_CIP && window.CPL_NC_CIP.isReady() && document.querySelectorAll(".cipx-prog .cipx-college-sel option").length > 50, null, { timeout: 20000 });
  await page.evaluate(() => {
    const sel = document.querySelector(".cipx-prog .cipx-college-sel");
    sel.value = Array.from(sel.options).find((o) => /Mt\. San Antonio/.test(o.textContent)).value;
    sel.dispatchEvent(new Event("change"));
  });
  await page.waitForSelector('.ncc [data-f="one"]', { state: "attached", timeout: 20000 });
  await page.evaluate(() => Array.from(document.querySelectorAll(".ncc")).find((x) => /You hold a credit CIP/.test(x.textContent)).querySelector('[data-f="toggle"]').click());
  await page.waitForSelector(".ncc-form", { state: "attached", timeout: 10000 });
  await page.waitForTimeout(200);
}

// Hand it over in place (Sam, 2026-11-20; commons_handover.js): one course's panel beside the CPL Commons front page
// (#commons/course/<control number>), or a college's hand-over pane in College Data Collection. A hand-over needs a
// reviewer's sign-in, so a signed-out sweep measures the sign-in line alone. For the drop box, the link, the pasted
// data and the API procedure boxes the seed stands in a fresh session the way cpl_session.js answers (as the funding
// curator's seed does) and lets the view draw again; no write can follow, since the sweep presses no control and
// aborts the tab's reads and writes.
async function seedHandover(page, theme, what, signedIn) {
  const hash = what === "college" ? "collect/outlines-blocked/college/north-orange-continuing-education/handover" : "commons/course/CCC000400628";
  await page.evaluate((h) => { if (location.hash.replace(/^#/, "") !== h) location.hash = h; }, hash);
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  const panel = what === "college" ? "#cdd-panel:not([hidden]) .cho-box" : "#cho-panel:not([hidden]) .cho-box";
  await page.waitForSelector(panel, { state: "attached", timeout: 60000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  if (signedIn) {
    await page.evaluate(() => {
      const s = { email: "seed@example.org", access_token: "seed", expires_at: Math.floor(Date.now() / 1000) + 3600 };
      if (window.CPL_SESSION) { window.CPL_SESSION.get = () => s; window.CPL_SESSION.isFresh = () => true; }
      window.dispatchEvent(new Event("cpl-session-changed"));
    });
    await page.waitForSelector(panel + " .cho-drop", { state: "attached", timeout: 60000 });
    // Every part of the box open, so each field is measured: the pasted data, the note, and each API procedure box.
    await page.evaluate(() => { document.querySelectorAll("details.cho-paste, details.cho-note, details.cho-api").forEach((d) => { d.open = true; }); });
  }
  await page.waitForTimeout(300);
}

// The Common Course Reference's Progress page (S559): COCI Lookup's Progress view, the Commons' opened page read
// from the real kb/status/commons.json the origin serves.
async function seedCociProgress(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "coci-lookup/progress") location.hash = "coci-lookup/progress"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForSelector("#cplcoci-progress .cplcoci-pg-groups", { timeout: 120000 });
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(300);
}

// Seeds MAP Users as a signed-in reviewer sees it (S358 UI pass): the cobi sweep opens
// the tab signed out with its reads aborted, so it paints only "Could not load". The
// "all" lens has one roster open and a nudge logged; the "gaps" lens has a curator's
// proposal editor open beside an ask, so every control and the proposed-fill tag paint.
async function seedMapUsers(page, theme, lens) {
  await page.evaluate(() => { try { localStorage.setItem("cpl_team_pass", "seed"); } catch (e) {} });
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "map-users") location.hash = "map-users"; });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.waitForFunction(() => { const M = window.CPL_MAP_USERS_TAB; return M && !M._state.loading; }, null, { timeout: 60000 });
  await page.evaluate((lens) => {
    const M = window.CPL_MAP_USERS_TAB, S = M._state, root = document.getElementById("map-users-root");
    const mix = { "CPL Coordinator": 1, Faculty: 6, Counselor: 3, Evaluator: 2 };
    S.summary = [];
    for (let i = 0; i < 14; i++) S.summary.push({ college: ["Foothill College", "Chaffey College", "Norco College"][i] || "College " + i,
      user_count: 20 - i, active_count: 15 - i, role_mix: mix, last_synced: "2026-10-09T18:55:30Z" });
    S.error = null; S.loading = false; S.lens = lens;
    S.nudges = { "Chaffey College": { last_nudged_at: "2026-10-02T17:00:00Z", last_nudged_by: "Ashley" } };
    S.rosterOpen = lens === "all" ? { "Foothill College": true } : {};
    S.gaps = [
      { college: "Alpha College", college_kind: "college", has_student_contact: false, proposed_source: "CPL Coordinator",
        proposed_name: "Pat Vega", proposed_email: "pat@alpha.edu", needs_ask: false, landing_page_url: "https://map.example/alpha", active_users: 4 },
      { college: "Beta College", college_kind: "college", has_student_contact: false, proposed_source: "CPL Assistant",
        proposed_name: null, proposed_email: "asst@beta.edu", needs_ask: false, landing_page_url: null, active_users: 2 },
      { college: "Gamma College", college_kind: "college", has_student_contact: false, proposed_source: null, proposed_name: null,
        proposed_email: null, needs_ask: true, ask_reason: "leadership only", landing_page_url: "https://map.example/gamma", active_users: 3 },
    ];
    S.propEdit = lens === "gaps" ? M._ckey("Alpha College") : null;
    // The landing pages' contacts (Sam, 2026-10-31): the column and the roster's section paint.
    S.landing = { synced: "2026-10-31T13:05:00Z", n: 2, by: { "Foothill College": [
      { college: "Foothill College", contact_title: "CPL Counselor", contact_name: "Ada Lovelace", contact_email: "ada@foothill.edu",
        map_users: [{ role: "Ambassador", status: "Active", college: "Foothill College" }] },
      { college: "Foothill College", contact_title: "School Certifying Official", contact_name: "Lin Ortiz", contact_email: "",
        map_users: [] }] } };
    M.render(root);
    const cell = root.querySelector('[data-roster-cell="Foothill College"]');
    if (cell) cell.innerHTML = M._rosterHtml([
      { first_name: "Ada", last_name: "Lovelace", email: "ada@foothill.edu", role_name: "CPL Coordinator", user_status: "Active",
        disciplines: "Mathematics, Computer Science, Engineering", last_updated_on: "2026-06-15", username: "alovelace" },
      { first_name: "Grace", last_name: "Hopper", email: "grace@foothill.edu", role_name: "Faculty", user_status: "Inactive",
        disciplines: "Computer Science", last_updated_on: "2025-11-02", username: "ghopper" }]) + M._landingHtml("Foothill College");
  }, lens);
  await page.waitForTimeout(300);
}

// Seeds My College's Reported expenditures section for the two targets below.
// The funding tab as a signed-in curator sees it (S364 UI pass): the scenario strip, the
// publish bar and every card's editing words (Remove, Hide from public, revenue/deduction).
// The sweep has no session to sign in with, so it stands in a fresh one the way
// cpl_session.js answers, then renders the tab again; no write can follow, since the
// sweep aborts the tab's reads and writes.
async function seedFundingCurator(page, theme) {
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    const s = { email: "seed@example.org", access_token: "seed", expires_at: Math.floor(Date.now() / 1000) + 3600 };
    if (window.CPL_SESSION) { window.CPL_SESSION.get = () => s; window.CPL_SESSION.isFresh = () => true; }
    const T = window.CPL_FUNDING_TAB;
    if (T && T.render) T.render();
  });
  await page.waitForTimeout(700);
  // First Light's greeting opens 650 ms after load and would cover the screenshots.
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.waitForTimeout(200);
}

// The funding tab under the noncredit outcomes lane (Scenario 4, 2026-10-22): the
// shared config switched to the outcomes lane with the two outcomes and the
// reported line, a feed carrying the count measures for two institutions and one
// standalone, the attestation read for one of them, signed in as a curator, with
// Mt San Antonio's and NOCE's drill-ins open. What this measures that no committed
// config paints yet: the outcome cards' section, the noncredit conditions on the
// Minimum Conditions line and the outcome rows in the institution table.
async function seedFundingNcOutcomes(page, theme) {
  await seedFundingCurator(page, theme);
  await page.evaluate(() => {
    const T = window.CPL_FUNDING_TAB;
    if (!T || !T._setShared) return;
    window.CPL_FUNDING_PERF = {
      as_of: "2026-10-22", suppress_below: 10,
      statewide: { pe: 1, pa_u: 10, p3_u: 10, nc_exh: 12, nc_cdcp: 500, nc_transition: 1 },
      colleges: { "Mt San Antonio": { pa_u: 100, p3_u: 50, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 },
        "Santa Barbara": { pa_u: 20, p3_u: 5, nc_exh: 7, nc_cdcp: 310, nc_transition: 1 } },
      feeders: {}, unmatched: {}, vet_star: {},
      origination: { in_scope: { "NOCE": { nc_exh: 3, nc_cdcp: 120, nc_transition: 0 } } }
    };
    const sh = T._getShared();
    T._setShared(Object.assign({}, sh, {
      ncLane: "outcomes",
      pool: Object.assign({}, sh.pool, { nc_portion_pct: 15 }),
      ncOutcomes: { "1": [
        { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits",
          metric: "Exhibits in MAP built or adopted for the noncredit program's learning", metric_src: "nc_exh",
          target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 },
          description: "Standing CPL opportunities for what the noncredit program teaches.",
          strategies: ["Adopt a statewide exhibit for a course the program mirrors"] },
        { key: "course", title: "Noncredit to Credit CPL Transition Support", share: 0.5, goals: ["A"], unit_word: "commitments",
          metric: "The college attests on its row with Attest for Priority 2 (the Noncredit Priority 2 attestation), describing a commitment completed within the funding period", metric_src: "nc_transition",
          target_rule: { kind: "fixed", n: 1 }, description: "A completed noncredit to credit CPL transition commitment." }
      ] },
      ncReported: [{ key: "students", title: "Former noncredit students awarded CPL credit",
        text: "Reported on the annual attestation from the college's SIS." }]
    }));
    T._setElig({ coordOk: true, coord: { "Mt San Antonio": true, "Santa Barbara": true },
      optin: { "Mt San Antonio": { status: "self_attested" }, "Santa Barbara": { status: "self_attested" } },
      ncAttest: { "Mt San Antonio": { college: "Mt San Antonio", fiscal_year: "2026-27", status: "self_attested",
        coordinator_name: "Jane Doe", coordinator_title: "Dean" } },
      // The CO's copy, so the signed-in line shows who attested and Reject (S470).
      ncAttestReview: [{ key: "Mt San Antonio", college: "Mt San Antonio", fiscal_year: "2026-27", status: "self_attested",
        attestor_name: "Sample Attester", attestor_title: "NCDEAN", attestor_email: "attester@example.edu",
        nc_awarded_count: 12, portfolio_course: "CCC000123456", requested_at: "2026-10-25T04:00:00Z" }] });
    T.render();
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    ["c:Mt San Antonio", "c:NOCE"].forEach((id) => {
      const tr = document.querySelector('#cplFundTable tbody tr[data-id="' + id + '"]');
      const open = tr && tr.nextElementSibling && tr.nextElementSibling.classList.contains("cplfund-detail");
      const caret = tr && tr.querySelector(".cplfund-caret");
      if (caret && !open) caret.click();
    });
  });
  await page.waitForTimeout(400);
  // NOCE has not attested: open its attestation form, so the sweep measures
  // the form a college fills in (S470).
  await page.evaluate(() => {
    const b = document.querySelector('#cplFundTable [data-ncattestopen="NOCE"]');
    if (b) b.click();
  });
  await page.waitForTimeout(300);
}

// The Budget editor as a signed-in editor sees it mid-save (S364): the auth widget,
// the editable cells, and one cell in each save state (saving, saved, failed), which
// show only while a write is in flight and never in the signed-out sweep. The session
// is the shape budget_editor.js reads from sessionStorage; the editor re-reads it on
// its own cpl-team-pass-dropped event.
async function seedBudgetEditor(page, theme) {
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "seed.seed.seed", email: "seed@example.org" }));
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    window.dispatchEvent(new CustomEvent("cpl-team-pass-dropped"));
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const cells = document.querySelectorAll('#budget-funding .budget-cell[data-editable="1"]');
    ["budget-saving", "budget-saved", "budget-error"].forEach((c, i) => { if (cells[i]) cells[i].classList.add(c); });
  });
  await page.waitForTimeout(300);
}

// Annual Workplan Goals as a signed-in editor sees it (S364): the auth widget's words, one
// editable cell in each save state, and, with `modal`, the Add new row dialog open. The
// session is the shape workplan_goals.js reads from sessionStorage; it re-reads on its own
// cpl-team-pass-dropped event.
async function seedWorkplanGoalsEditor(page, theme, modal) {
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate((openModal) => {
    try {
      sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "seed.seed.seed", email: "seed@example.org" }));
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    window.dispatchEvent(new CustomEvent("cpl-team-pass-dropped"));
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const cells = document.querySelectorAll("#tab-workplan-goals .wpg-editable");
    ["wpg-saving", "wpg-saved", "wpg-error"].forEach((c, i) => { if (cells[i]) cells[i].classList.add(c); });
    if (openModal) { const add = document.querySelector("#tab-workplan-goals .wpg-btn-add"); if (add) add.click(); }
  }, !!modal);
  await page.waitForTimeout(300);
}

// Annual Workplan Goals, keyboard and phone (S375 UI pass): an editor reaches a value
// by Tab and opens it with Enter, Escape hands focus back, and below 560px each
// sub-activity is a card that fits the screen. Behavior, not shape: jsdom proves the
// attributes (tests/annual_goals_ui_pass.test.js); this proves the browser obeys them.
async function workplanGoalsKeyboardChecks(page) {
  const out = [];
  // The keyboard page opens without the route's hash (as seedContracts notes): open the tab.
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "workplan-goals") location.hash = "workplan-goals"; });
  await page.waitForTimeout(400);
  out.push(await page.evaluate(() => {
    const c = document.querySelector('#tab-workplan-goals td.wpg-editable[data-editable="1"]');
    if (!c) return { name: "a goal value takes focus", ok: false, detail: "no editable value (not signed in?)" };
    c.focus();
    return { name: "a goal value takes focus", ok: document.activeElement === c && c.getAttribute("tabindex") === "0",
      detail: (c.getAttribute("data-aid") || "") + " " + (c.getAttribute("data-yr") || "") };
  }));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  out.push(await page.evaluate(() => {
    const i = document.activeElement;
    return { name: "Enter opens a named field", ok: !!i && i.tagName === "INPUT" && !!i.getAttribute("aria-label"),
      detail: i ? (i.getAttribute("aria-label") || "(unnamed " + i.tagName + ")") : "nothing focused" };
  }));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  out.push(await page.evaluate(() => {
    const a = document.activeElement;
    return { name: "Escape returns focus to the value", ok: !!a && a.tagName === "TD" && a.classList.contains("wpg-editable"),
      detail: a ? a.tagName + "." + a.className : "nothing focused" };
  }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  out.push(await page.evaluate(() => {
    const t = document.querySelector("#tab-workplan-goals .wpg-annual-table");
    if (!t) return { name: "below 560px each sub-activity is a card", ok: false,
      detail: "no .wpg-annual-table: the page predates the S375 renderer (the next cron run rebuilds it)" };
    const r = t.querySelector(".wpg-r");
    const sc = t.closest(".wpg-annual-scroll");
    // S426: the row is a wrapping flex line (a cell takes the width its number needs).
    const grid = r && /^(grid|flex)$/.test(getComputedStyle(r).display);
    const fits = sc && sc.scrollWidth <= sc.clientWidth + 1;
    return { name: "below 560px each sub-activity is a card", ok: !!(grid && fits),
      detail: "row display " + (r ? getComputedStyle(r).display : "?") + ", scroller " + (sc ? sc.scrollWidth + "/" + sc.clientWidth : "?") };
  }));
  return out;
}

// Contracts as a reviewer sees it (S364 UI pass): the register is gated, so the signed-out
// cobi sweep measures the gate. The seed stubs the tab's four reads with the V0718 fixture
// from tests/contracts.test.js (matched by table, the narrowest point), holds a reviewer
// session so the ledger's quarters and the documents' controls are live, and opens Goal 1
// and its first deliverable.
async function seedContracts(page, theme) {
  // The motion check seeds a page opened without the route's hash, and contracts.js loads
  // only when its tab activates: open the tab first, as seedProgress does.
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "contracts") location.hash = "contracts"; });
  await page.waitForFunction(() => !!window.CPL_CONTRACTS, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "aaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbbbb.cccccccccccccccccccc", email: "seed@example.org" }));
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const C = { id: "c1", agreement_no: "V0718", title: "Mapping Articulated Pathways for CPL",
      vendor_name: "Academic Senate for California Community Colleges", vendor_short: "ASCCC",
      fiscal_agent: "Rancho Santiago CCD", amount_total: "1063900.00", term_start_est: "2025-06-30",
      term_executed: "2025-08-07", term_end: "2028-06-30", status: "executed", parse_status: "proposed",
      co_monitor: { name: "Monitor Name", email: "monitor@example.org" },
      vendor_contact: { name: "Contact Name", title: "Representative" },
      funding_ref: { funding_year: "2024-25", chapter: "22", statute: "2024" }, invoice_cadence: "quarterly",
      report_clause: "Every quarterly invoice must include a summary of tasks performed for each deliverable.",
      report_clause_ref: "Section D", findings: [{ title: "The term start is ambiguous", detail: "Cover page vs Section B.", ref: "Section B" }] };
    const D = [
      { id: "d1", contract_id: "c1", goal_no: 1, goal_title: "Expand faculty-led development", goal_amount: "376120.00", seq: 1,
        kind: "obligation", status: "not_started", label: "Form 15-30 distinct faculty workgroups", countable_target: "15-30",
        countable_unit: "workgroups", recorded_count: null, source_ref: "Goal 1, deliverable 1",
        goal_outcome: "College credit recommendations documented on CPL exhibits.",
        detail: { verbatim: "Form 15-30 distinct faculty workgroups.", parts: ["Developing credit recommendations"],
          funded_by: "Faculty stipends", evaluated_by: "Quarterly check-ins.", note: "The hourly rate is not stated." } },
      { id: "d2", contract_id: "c1", goal_no: 1, seq: 2, kind: "obligation", status: "complete", label: "Recruit faculty for each workgroup", recorded_count: null },
      { id: "d3", contract_id: "c1", goal_no: 1, seq: 50, kind: "evaluation", status: "not_started", cadence: "quarterly", label: "Quarterly check-ins with the Chancellor's Office" },
      { id: "d4", contract_id: "c1", goal_no: 2, goal_title: "Strengthen faculty leadership", goal_amount: "567780.00", seq: 1, kind: "obligation",
        status: "in_progress", label: "Appoint and stipend CPL Liaisons", countable_target: "115", countable_unit: "liaisons", recorded_count: 40 },
      { id: "d5", contract_id: "c1", goal_no: 2, seq: 10, kind: "role_duty", status: "not_started", label: "Serve as primary points of contact" },
    ];
    const R = [{ id: "r1", contract_id: "c1", period_label: "2025-26 Q1", status: "received" }];
    const F = [{ id: "f1", contract_id: "c1", kind: "agreement", filename: "V0718_executed.pdf", mime: "application/pdf",
      bytes: 812345, pages: 42, doc_date: "2025-08-07", storage_path: "c1/V0718.pdf" }];
    const real = window.fetch;
    window.fetch = function (url, opts) {
      const u = String(url);
      const body = /\/cpl_contracts\?/.test(u) ? [C] : /\/cpl_contract_deliverables\?/.test(u) ? D
        : /\/cpl_contract_reports\?/.test(u) ? R : /\/cpl_contract_documents\?/.test(u) ? F : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    if (window.CPL_CONTRACTS) window.CPL_CONTRACTS.activate();
  });
  await page.waitForFunction(() => window.CPL_CONTRACTS && window.CPL_CONTRACTS._state.contracts.length && !window.CPL_CONTRACTS._state.loading,
    null, { timeout: 20000 });
  await page.evaluate(() => {
    const g = document.querySelector('#contracts-root [data-goal] .ctr-gh');
    if (g) g.click();
    const t = document.querySelector('#contracts-root [data-toggle]');
    if (t) t.click();
  });
  await page.waitForTimeout(300);
}

// Team & RACI in edit mode (S365): the stored team phrase unlocks editing exactly as a real
// session does, and the seed stubs the tab's two reads (team_members, item_raci) so the matrix
// paints its editable cells, each a button since S365, and one row holds the jump highlight.
// With `view` "directory" it shows the
// Team Directory, whose name, role, email and status cells are buttons too.
async function seedRaciEditor(page, theme, view) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "raci") location.hash = "raci"; });
  await page.waitForFunction(() => !!window.CPL_RACI_TAB, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const M = [
      { id: "m1", name: "Member One", email: "one@example.org", role: "Operations", nudge: true,
        last_nudged_at: "2026-09-01T00:00:00Z", last_response_at: null },
      { id: "m2", name: "Member Two", email: "two@example.org", role: "", nudge: false, last_nudged_at: null, last_response_at: null },
    ];
    const RR = [{ item_type: "project", item_id: "1.1", raci: { R: [{ name: "Member One" }], A: [], C: [], I: [] } }];
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/team_members\?/.test(u) ? M : /\/item_raci\?/.test(u) ? RR : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_RACI_TAB.boot();
  });
  await page.waitForFunction(() => !!document.querySelector("#raci-root .raci-cell-btn"), null, { timeout: 20000 });
  // The row a Where-To jump lands on holds --gold-soft for 2.6 s (focusItem). Hold it, at
  // its steady fill (the fade's first frames are motion, not a state), so its words measure.
  if (view !== "directory") await page.evaluate(() => {
    const row = document.querySelector('#raci-root tr[data-raci-key="project:1.1"]');
    if (row) { row.classList.add("raci-row-focus"); row.querySelectorAll("td").forEach((td) => { td.style.animation = "none"; }); }
  });
  if (view === "directory") {
    await page.evaluate(() => {
      const t = Array.from(document.querySelectorAll("#raci-root .raci-tg")).find((b) => /Directory/.test(b.textContent));
      if (t) t.click();
    });
    await page.waitForFunction(() => !!document.querySelector("#raci-root .raci-edit-btn"), null, { timeout: 20000 });
  }
  await page.waitForTimeout(300);
}

// Letters, Memos & Reports with the team phrase (the side session beside S457, 2026-10-23):
// the register, one record open with its composer and its recipients table. The seed holds
// the phrase, stubs the four reads (cpl_comms, map_college_contacts, map_colleges, the JST
// feed) with synthetic rows (never a live row: the roster is gated), and opens one record.
async function seedCommsRegister(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "letters") location.hash = "letters"; });
  await page.waitForFunction(() => !!window.CPL_COMMS, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const C = [
      { id: "c1", slug: "jst-upload-ceos-seed", title: "JST uploads and the 2026-2028 funding, to the CEOs", comm_type: "email",
        audience: "ceos", status: "draft", to_roles: ["ceo"], cc_roles: ["vpaa", "vpss"], colleges: null,
        subject: "CPL Initiative: {college} and the Joint Services Transcript upload",
        body: "Dear {salutation},\n\nMAP holds {jst} JSTs against {vets} enrolled veterans at {college} ({jst_pct}).\n\nSincerely,\n{sender}",
        sender: "Seed Sender, MAP team", occasion: "7th Annual CPL Summit", note: null, library_id: null, made_by: "Seed Author",
        added_by: "Seed Author", updated_by: null, created_at: "2026-10-23T17:00:00Z", updated_at: "2026-10-23T17:00:00Z", retired_at: null },
      { id: "c2", slug: "team-note-seed", title: "What changed in the funding model", comm_type: "team_note", audience: "map_team",
        status: "final", to_roles: [], cc_roles: [], colleges: null, subject: null, body: "A seeded note.", sender: null, occasion: null,
        note: null, library_id: "lib9", made_by: "Seed Author", added_by: "Seed Author", updated_by: "Seed Author",
        created_at: "2026-10-22T10:00:00Z", updated_at: "2026-10-22T12:00:00Z", retired_at: null },
    ];
    const K = [
      { college: "Alpha College", ceo: "Dr. Jennifer Seed", ceo_email: "ceo@alpha.example", vpaa: "Kathryn Seed", vpaa_email: "cio@alpha.example",
        vpss: "Idania Seed", vpss_email: "csso@alpha.example", primary_contact: "", primary_contact_email: "", cpl_coordinator: "Pat Seed",
        cpl_coordinator_email: "pat@alpha.example", landing_page_url: "https://map.rccd.edu/alpha", synced_at: "2026-10-22T17:42:15Z" },
      { college: "Beta Community College", ceo: "Kevin Seed", ceo_email: "ceo@beta.example", vpaa: "", vpaa_email: "", vpss: "", vpss_email: "",
        primary_contact: "", primary_contact_email: "", cpl_coordinator: "", cpl_coordinator_email: "", landing_page_url: "", synced_at: "2026-10-22T17:42:15Z" },
      { college: "Gamma College", ceo: "", ceo_email: "", vpaa: "Angela Seed", vpaa_email: "cio@gamma.example", vpss: "", vpss_email: "",
        primary_contact: "", primary_contact_email: "", cpl_coordinator: "", cpl_coordinator_email: "", landing_page_url: "", synced_at: "2026-10-22T17:42:15Z" },
    ];
    const G = [
      { college_id: 1, college_name: "Alpha College", variants: ["ALPHA"], entity_kind: "college", district: "Alpha CCD" },
      { college_id: 2, college_name: "Beta Community College", variants: ["Beta College"], entity_kind: "college", district: "Beta CCD" },
      { college_id: 3, college_name: "Gamma College", variants: [], entity_kind: "continuing_education", district: "Gamma CCD" },
    ];
    const J = { scraped_at: "2026-10-23T14:17:45Z", star_threshold: 0.75, statewide: { vets: 33435, jst: 29272, star_colleges: 63 },
      colleges: { "Alpha College": { vets: 100, jst: 52, star: false }, "Beta College": { vets: 80, jst: 70, star: true } } };
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/cpl_comms\?/.test(u) ? C : /\/map_college_contacts\?/.test(u) ? K : /\/map_colleges\?/.test(u) ? G : /veteran_jst\.json/.test(u) ? J : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_COMMS.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#letters-root .cm-item"), null, { timeout: 20000 });
  await page.evaluate(() => { const b = document.querySelector('#letters-root [data-open="c1"]'); if (b) b.click(); });
  await page.waitForFunction(() => !!document.querySelector("#letters-root table.cm-t"), null, { timeout: 20000 });
  await page.evaluate(() => { const b = document.querySelector('#letters-root [data-preview="0"]'); if (b) b.click(); });
  await page.waitForTimeout(300);
}

// My CPL Stories with the team phrase (S801, 2026-12-12): two seeded stories in the List and one open in the editing
// sidebar, with its held fields drawn disabled. The unseeded route reaches only the sign-in gate. S802 (2026-12-13): the
// rows carry photos and show_logo, so the additional photos, the logo choice and Sharpen are measured. S839
// (2026-12-18): they carry crops too, and the first has a photo, so the crop box (Crop this view) is measured open.
async function seedCplStories(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "cpl-stories") location.hash = "cpl-stories"; });
  await page.waitForFunction(() => !!window.CPL_STORIES_TAB, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const R = [
      { id: "s1", story_key: "seed-one", display_name: "Seed O.", college: "Seed College", path: "Seed training → Seed degree", units: "12",
        headline: "Seed headline.", short_story: "A short seed story.", story: "A long seed story.", full_story: "A full seed story.", rating: 4,
        status: "Published", status_why: "", look: [], consent: "Not recorded", release: {}, frame: {}, web: { name: "Seed" }, updated_at: "2026-12-12T12:00:00Z",
        photos: [], show_logo: true, crops: {},
        photo_url: "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='600' height='800'><rect width='600' height='800' fill='gray'/></svg>") },
      { id: "s2", story_key: "seed-two", display_name: "Seed T.", college: "Seed College", path: "Seed work → Seed certificate", units: null,
        headline: "Another seed.", short_story: "", story: "", full_story: "", rating: null, status: "Needs a look", look: ["Check the units"],
        consent: "Asked", release: {}, frame: {}, web: {}, updated_at: "2026-12-11T12:00:00Z", photos: [], show_logo: false, crops: {} },
    ];
    const real = window.fetch;
    window.fetch = function (url) {
      if (/\/cpl_stories\?/.test(String(url))) return Promise.resolve(new Response(JSON.stringify(R), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_STORIES_TAB.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#cpl-stories-root .cst-t tbody tr"), null, { timeout: 20000 });
  await page.evaluate(() => { const b = document.querySelector('#cpl-stories-root [data-open="seed-one"]'); if (b) b.click(); });
  await page.waitForFunction(() => !!document.getElementById("cst-panel"), null, { timeout: 20000 });
  // S802: the Sharpen slider and the deck's first step are on screen too, with the College and Find a story controls.
  await page.evaluate(() => {
    const s = document.querySelector('#cpl-stories-root [data-act="sharpen"]'); if (s) s.click();
    const d = document.querySelector('#cpl-stories-root [data-act="deck"]'); if (d) d.click();
    const c = document.querySelector('#cpl-stories-root [data-act="crop"]'); if (c) c.click();
  });
  await page.waitForFunction(() => !!document.getElementById("cst-cbox"), null, { timeout: 20000 });
  await page.waitForTimeout(300);
}

// The Library with the team phrase (Version 22, SkyCartwheel 2026-11-05): a ready draft with What changed and its
// accessibility check, a request a session makes, a project of two, and a card's revise box open. The unseeded
// cobi:library route reaches only the locked view, so it never measured these.
async function seedLibrary(page, theme, view) {
  const want = view === "list" ? "library" : "library/cards";
  await page.evaluate((h) => { if (location.hash.replace(/^#/, "") !== h) location.hash = h; }, want);
  await page.waitForFunction(() => !!window.CPL_LIBRARY, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cpl_library_author", "Seed Author");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
    const R = [
      { id: "s1", slug: "seed-visual", title: "Seed Starting Points", kind: "visual", project: "Seed project", occasion: "Seed meeting",
        made_on: "2026-10-23", version: "2", status: "draft", seen_by: "public", home: "web", url: P + "seed-visual/", public_listed: true,
        extent: "One page", file_type: "html", for_kind: "agency", for_name: "Seed grantees", summary: "A card per seeded project.",
        refresh_note: "Add Request Adopt links.", sources: [], versions: [], updated_at: "2026-11-05T10:00:00Z",
        regen: { requested_at: "2026-11-04T10:00:00Z", requested_by: "Seed Author", publish: "show", ready_at: "2026-11-04T10:02:00Z", draft_id: "d1" } },
      { id: "s2", slug: "seed-notes", title: "Seed notes", kind: "document", project: "Seed project", occasion: "Seed meeting",
        made_on: "2026-10-22", status: "draft", seen_by: "team", home: "web", url: "https://claude.ai/artifact/seed", sources: [], versions: [],
        updated_at: "2026-11-05T09:00:00Z" },
      { id: "s3", slug: "seed-deck", title: "Seed summit deck", kind: "deck", occasion: "Seed summit", made_on: "2026-10-20", version: "1",
        status: "approved", seen_by: "colleges", home: "drive", url: "https://studentrcc.sharepoint.com/sites/x/seed.pptx", extent: "12 slides",
        file_type: "pptx", refresh_note: "Update the counts.", sources: [], versions: [], updated_at: "2026-11-05T08:00:00Z",
        regen: { requested_at: "2026-11-05T08:00:00Z", requested_by: "Seed Author", publish: "show" } },
      { id: "s4", slug: "seed-memo", title: "Seed memo", kind: "document", occasion: "Seed summit", made_on: "2026-10-19", version: "1",
        status: "presented", seen_by: "team", home: "web", url: "https://claude.ai/artifact/seed2", extent: "Two pages", file_type: "docx",
        sources: [], versions: [], updated_at: "2026-11-05T07:00:00Z" },
    ];
    const D = [{ id: "d1", summary: "Added a Request Adopt link beside each course.", request: { pairs: [{ was: "<td>FIRE 155</td>", now: '<td>FIRE 155 <a href="#">Request Adopt</a></td>' }] },
      html: '<!doctype html><html lang="en"><head><title>Seed</title></head><body><h1>Seed</h1><p>Words.</p></body></html>' }];
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/cpl_library\?/.test(u) ? R : /\/cpl_library_drafts\?/.test(u) ? D : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_LIBRARY.activate();
  });
  if (view === "list") {
    // The List: a row's Open puts its card in the bottom bar, with What changed and its check (Sam's mock, 2026-12-02).
    await page.waitForFunction(() => !!document.querySelector("#libl-host tbody tr"), null, { timeout: 20000 });
    await page.evaluate(() => {
      const tr = Array.prototype.filter.call(document.querySelectorAll("#libl-host tbody tr"), (r) => /Seed Starting Points/.test(r.textContent))[0];
      const t = tr && tr.querySelector("[data-baropen]");
      if (t) t.click();
    });
    await page.waitForFunction(() => /Accessibility checked/.test((document.getElementById("lib-bar") || {}).textContent || ""), null, { timeout: 20000 });
    // The create box open, a new piece's fields and More about it shown (one form, 2026-11-06).
    await page.evaluate(() => { ["lib-boxfold", "ls-more"].forEach((id) => { const d = document.getElementById(id); if (d) d.open = true; }); });
    await page.waitForTimeout(150);
    return;
  }
  await page.waitForFunction(() => /Accessibility checked/.test((document.getElementById("library-root") || {}).textContent || ""), null, { timeout: 20000 });
  await page.evaluate(() => { const b = document.querySelector('#library-root [data-revise="s4"]'); if (b) b.click(); });
  await page.waitForTimeout(300);
}

// Noncredit & Learning Partners with the team phrase (S365): notes, artifacts and Revise
// controls render only for a team-phrase holder, so the unseeded sweep never painted them.
// The seed holds the phrase, stubs the three reads (nc_partner_notes, nc_artifacts,
// nc_integration_backlog) and activates the tab again, which repaints and re-pulls them.
async function seedNcPartnersEditor(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "nc-learning-partners") location.hash = "nc-learning-partners"; });
  await page.waitForFunction(() => !!window.CPL_NC_LEARNING_PARTNERS, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const N = [
      { id: "n1", item_id: "OPP-3", body: "A seeded note on an opportunity.", author: "Seed Author",
        created_at: "2026-10-01T00:00:00Z", promoted_at: null, promoted_to: null },
      { id: "n2", item_id: "Q-1", body: "A seeded note, already promoted.", author: "Seed Author",
        created_at: "2026-09-20T00:00:00Z", promoted_at: "2026-09-25T00:00:00Z", promoted_to: "register" },
    ];
    const A = [{ id: "a1", item_id: "OPP-3", url: "https://example.org/artifact", title: "A seeded artifact",
      source: "link", why: "Context for the opportunity.", added_by: "Seed Author", created_at: "2026-10-02T00:00:00Z", integrated_at: null }];
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/nc_partner_notes\?/.test(u) ? N : /\/nc_artifacts\?/.test(u) ? A : /\/nc_integration_backlog\?/.test(u) ? [] : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_NC_LEARNING_PARTNERS.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#nc-learning-partners-root .nclp-revise, .nclp-revise"), null, { timeout: 20000 });
  await page.waitForTimeout(300);
}

// Governance with the team phrase (S366): the register is gated on the read, so the
// unseeded sweep measures only the locked banner. The seed holds the phrase, stubs the
// four gated reads (map_contact_gaps, map_college_nudges, sierra_feedback,
// governance_owners) so every live cell and both red states paint, activates the tab,
// and opens Docs & doctrine with one lane expanded. The register, the drift scan and the
// docs index are the committed files, served as they are on Pages.
async function seedGovernance(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "governance") location.hash = "governance"; });
  await page.waitForFunction(() => !!window.CPL_GOVERNANCE, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const G = [
      { college: "College One", college_kind: "college", has_student_contact: true, has_coordinator: true,
        landing_page_url: "https://example.org/one", active_users: 4, synced_at: "2026-10-10T06:00:00Z" },
      { college: "College Two", college_kind: "college", has_student_contact: false, has_coordinator: true,
        landing_page_url: null, active_users: 0, synced_at: "2026-10-10T06:00:00Z" },
    ];
    const NU = [{ college: "College Two", last_nudged_at: "2026-10-01T00:00:00Z" }];
    const FB = [{ page: "sierra", status: "new" }, { page: "sierra", status: "addressed" }];
    const OW = [{ register_id: "DR-01", owner: "Member One", note: "Owns the student contact field.",
      set_by: "seed@example.org", set_at: "2026-10-02T00:00:00Z" }];
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/map_contact_gaps\?/.test(u) ? G : /\/map_college_nudges\?/.test(u) ? NU
        : /\/sierra_feedback\?/.test(u) ? FB : /\/governance_owners\?/.test(u) ? OW : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_GOVERNANCE.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#governance-root .gov-table"), null, { timeout: 20000 });
  await page.evaluate(() => {
    const d = document.querySelector("#governance-root .gov-docs");
    if (d) d.open = true;
  });
  await page.waitForFunction(() => !!document.querySelector("#governance-root .gov-lane"), null, { timeout: 20000 });
  await page.evaluate(() => {
    const l = document.querySelector("#governance-root .gov-lane");
    if (l) l.open = true;
  });
  await page.waitForTimeout(300);
}

// Team Phrases signed in as a reviewer (S366): the phrases are readable only to a reviewer,
// so the unseeded sweeps measure the sign-in form alone. The seed stores a reviewer session
// the way the tab reads it, stubs the team_access read with four rows, activates the tab,
// and paints one revealed phrase and a saved and a failed message.
async function seedTeamPhrases(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "team-phrases") location.hash = "team-phrases"; });
  await page.waitForFunction(() => !!window.CPL_TEAM_PHRASES, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "seed.seed.seed", refresh_token: "seed",
        email: "seed@example.org", exp: Date.now() + 3600 * 1000 }));
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const ROWS = ["team", "ci", "gr", "fin"].map((id) => ({ id, secret: "seed-" + id + "-phrase", updated_at: "2026-10-01T00:00:00Z" }));
    const real = window.fetch;
    window.fetch = function (url) {
      if (/\/team_access\?/.test(String(url))) {
        return Promise.resolve(new Response(JSON.stringify(ROWS), { status: 200, headers: { "Content-Type": "application/json" } }));
      }
      return real.apply(this, arguments);
    };
    window.CPL_TEAM_PHRASES.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#team-phrases-root [data-phrase]"), null, { timeout: 20000 });
  await page.evaluate(() => {
    const T = window.CPL_TEAM_PHRASES, st = T._state;
    st.reveal.ci = true;
    st.msg.team = { text: "Saved. Share the new phrase with the people who need it.", kind: "ok" };
    st.msg.gr = { text: "save failed (500)", kind: "err" };
    T.render(document.getElementById("team-phrases-root"));
  });
  await page.waitForTimeout(300);
}

// First Light as a reviewer sees it (S642, #3153): the tab draws its sets only for a personal sign-in, so the
// signed-out cobi sweep measures the sign-in box. The seed holds a reviewer session, closes the greeting, and
// opens one view by its address. Every file the views read is local, so nothing is stubbed.
async function seedFirstLight(page, theme, view) {
  await page.evaluate(() => {
    try {
      sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "aaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbbbb.cccccccccccccccccccc",
        email: "seed@example.org", exp: Date.now() + 3600 * 1000 }));
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
  });
  await page.evaluate((v) => { location.hash = "first-light/" + v; }, view);
  await page.waitForFunction(() => !!window.CPL_FIRST_LIGHT_TAB, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => window.CPL_FIRST_LIGHT_TAB.activate());
  await page.waitForFunction(() => !!document.querySelector("#first-light-root .flt-grid"), null, { timeout: 20000 });
  await page.waitForTimeout(300);
}

// Admin as a reviewer sees it (S368 UI pass): the tab is gated, so the signed-out cobi sweep
// measures the gate. The seed holds a reviewer session and stubs the two reads that need one,
// cobi_rls_gates() and cobi_live_session, and the menu's own (cobi_nav, two views kept for people who
// are signed in), which the Front page card opens on. That card has its other places open and one of
// them added, so Save and every note paint. The gate fixture gives each table the tab's surface
// file names one of the seven gate shapes in turn, so every badge paints. kb/dependency_map.json
// is a local file and loads for real. `open` names the arrange row left open: "tab" for
// rename and sites, "vis" for who sees it.
async function seedAdmin(page, theme, open) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "admin") location.hash = "admin"; });
  await page.waitForFunction(() => !!window.CPL_ADMIN_TAB, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "aaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbbbb.cccccccccccccccccccc", email: "seed@example.org" }));
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const tabs = (window.COBI_ADMIN_SURFACE && window.COBI_ADMIN_SURFACE.tabs) || {};
    const names = [];
    Object.keys(tabs).forEach((k) => (tabs[k].reads || []).concat(tabs[k].writes || []).forEach((t) => {
      if (names.indexOf(t) === -1) names.push(t);
    }));
    const SHAPES = [
      { rls_enabled: true, select_gate: "is_allowed_reviewer()" },
      { rls_enabled: true, select_gate: "(is_allowed_reviewer() OR team_pass_ok())" },
      { rls_enabled: true, select_gate: "true" },
      { rls_enabled: true, select_gate: "(is_allowed_reviewer() OR fin_pass_ok())" },
      { rls_enabled: true, select_gate: "(gr_pass_ok() OR is_allowed_reviewer())" },
      { rls_enabled: true, select_gate: null },
      { rls_enabled: false, select_gate: null },
    ];
    const GATES = names.map((t, i) => Object.assign({ tbl: t, kind: "table", policy_count: 2 }, SHAPES[i % SHAPES.length]));
    const LIVE = [{ active: true, session_url: "https://example.org/live", expires_at: new Date(Date.now() + 3600e3).toISOString(), auto_announce: true }];
    const MENU = ["commons", "memory"].map((key) => ({ kind: "tab", key, audience: "signed_in" }));
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/rpc\/cobi_rls_gates/.test(u) ? GATES : /\/cobi_live_session\?/.test(u) ? LIVE : /\/cobi_nav\?/.test(u) ? MENU : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_NAV_OVERLAY.load();
    window.CPL_ADMIN_TAB._state.loadState = "idle";
    window.CPL_ADMIN_TAB.activate();
  });
  await page.waitForFunction(() => window.CPL_ADMIN_TAB._state.loadState === "ok"
    && !!document.querySelector("#admin-root .adm-table") && !!document.querySelector("#admin-root .adm-front ol"), null, { timeout: 20000 });
  await page.evaluate((open) => {
    const A = window.CPL_ADMIN_TAB, st = A._state;
    const first = A._navItems().filter((it) => !it.link)[0];
    if (first) st.editKey = open + ":" + first.tab;
    A.render(document.getElementById("admin-root"));
    ["more", "show"].forEach((act) => document.querySelector('.adm-front [data-front="' + act + '"]').click());
  }, open);
  await page.waitForTimeout(400);
}

// MAP Team Queue as a phrase holder sees it (S368 UI pass): the queue is gated, so the
// signed-out cobi sweep measures the lock. The seed holds the team phrase and stubs the five
// table reads with tests/map_team_queue.test.js's fixture shapes, dated back from today so
// ages run from days to weeks; the two kb/ files and map_users.js load for real. Cleared
// items are shown so their state paints too.
async function seedMapQueue(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "map-queue") location.hash = "map-queue"; });
  await page.waitForFunction(() => !!window.CPL_MAP_QUEUE, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
    const GAPS = [
      { college: "Chaffey College", primary_contact_email: "a@example.edu", synced_at: ago(3) },
      { college: "Gavilan College", primary_contact_email: null, synced_at: ago(3) },
      { college: "Mission College", primary_contact_email: null, synced_at: ago(3) },
      { college: "Seed Valley College", primary_contact_email: null, synced_at: ago(3) },
      { college: "Seed Coast College", primary_contact_email: null, synced_at: ago(3) },
    ];
    const FEEDBACK = [
      { created_at: ago(38), status: "new", page: "sierra", rating: "down" },
      { created_at: ago(9), status: "new", page: "sierra", rating: "up" },
      { created_at: ago(2), status: "addressed", page: "sierra", rating: "down" },
    ];
    const OWNERS = [{ register_id: "DR-01", owner: "Seed Owner" }];
    const LOADS = [{ table_name: "map_student_credit", loaded_at: ago(4) }];
    // S708: the statewide list of exhibits with no credit recommendation, so a college line's in-place list paints.
    const REVIEW = { written_at: ago(1), colleges: [], held: [], no_cr: { of: 3085, owners_read: "2026-10-26T23:35Z", rows: [
      { id: "MAPSEED-1-001", title: "Seed Portrait Photography", type: "Credit By Exam", college: "Seed Valley College" },
      { id: "MAPSEED-2-001", title: "Seed Creative Careers Dance", type: "Portfolio Review", college: "Seed Valley College" },
      { id: "MAPSEED-3-001", title: "Seed Website Design", type: "Credit By Exam", college: "" }] } };
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /kb\/exhibits_review\.json/.test(u) ? REVIEW
        : /\/map_contact_gaps\?/.test(u) ? GAPS : /\/sierra_feedback\?/.test(u) ? FEEDBACK
        : /\/governance_owners\?/.test(u) ? OWNERS : /\/map_college_nudges\?/.test(u) ? []
        : /\/map_data_loads\?/.test(u) ? LOADS : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    const st = window.CPL_MAP_QUEUE._state;
    st.items = null; st.showClear = true;
    window.CPL_MAP_QUEUE.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#map-queue-root .mtq-item"), null, { timeout: 20000 });
  await page.evaluate(() => { const d = document.querySelector("#map-queue-root details.mtq-col:not([data-mtq-college])"); if (d) d.open = true; });
  await page.waitForTimeout(300);
}

// GR Priorities as a GR phrase holder sees it (S394 UI pass): the register is gated, so the
// signed-out cobi sweep measures the lock. The seed holds a GR phrase and stubs the tab's
// five reads with tests/gr_priorities.test.js's and tests/gr_memos.test.js's synthetic
// shapes (never a live row: the register's content is gated), each state a row can take:
// a derived citation, an adopted item, a red pathway, a memo with sections, two areas
// sharing a section, and an artifact with no safe link.
async function seedGrPriorities(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "gr-priorities") location.hash = "gr-priorities"; });
  await page.waitForFunction(() => !!window.CPL_GR, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      localStorage.setItem("cpl_gr_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const AREAS = [
      { id: "cpl", title: "Credit for Prior Learning", division: "ESS", status: "active", sort: 1,
        summary: "Title 5 and Ed. Code revisions under consideration for CPL.",
        narrative: { thesis: "A <b>regulation</b> question.", caveat: "Seed text for the measurement." } },
      { id: "dual-enrollment", title: "Dual Enrollment", division: "ESS", status: "active", sort: 2, summary: "Seed area." },
    ];
    const REVS = [
      { id: "1", area_id: "cpl", n: 1, title: "Item one", grp: "Scope", summary: "<p>One <a href=\"https://x.example.org/a\">\u00a755050</a>.</p>",
        consideration: "consider", instrument: null, pathway: ["g", "y"], citations: ["T5 \u00a755050"],
        citations_derived: true, ed_first: "No", status: "proposed", updated_by: "someone@example.org" },
      { id: "2", area_id: "cpl", n: 2, title: "Item two", grp: "Scope", summary: "Two.", consideration: null,
        instrument: null, pathway: ["y"], citations: ["T5 \u00a755023", "EC \u00a776004"], citations_derived: false,
        ed_first: "No", status: "adopted", updated_by: null },
      { id: "3", area_id: "cpl", n: 7, title: "Apportionment", grp: "Funding", summary: "Hard one.", consideration: "risk",
        instrument: null, pathway: ["r"], citations: ["T5 \u00a758050"], citations_derived: false,
        ed_first: "Yes", status: "proposed", updated_by: null },
    ];
    const CROSS = REVS.map((r) => ({ area_id: r.area_id, citations: r.citations }))
      .concat([{ area_id: "dual-enrollment", citations: ["EC \u00a776004"] }]);
    const ARTS = [
      { id: "a1", area_id: "cpl", title: "A memo", url: "https://x.example.org/m", kind: "memo", source: "CCCCO",
        division: "ESS", why: "Sets the baseline.", citations: ["T5 \u00a755050"], added_by: "someone@example.org",
        created_at: "2026-10-01T00:00:00Z" },
      { id: "a2", area_id: "cpl", title: "Not a link", url: "javascript:alert(1)", kind: "other", source: null,
        division: null, why: null, citations: [], added_by: null, created_at: "2026-09-01T00:00:00Z" },
    ];
    const MEMOS = [{ id: "m1", area_id: "cpl", memo_key: "A", title: "What existing law and regulation already provide",
      audience: "CIOs, CSSOs, Senate Presidents", from_line: "[Office]", date_line: "[Issue upon adoption]",
      status: "draft", hold_note: "Issues only after the pending revisions are adopted.",
      purpose: "Colleges pause CPL work over requirements they believe exist.", sort: 1 }];
    const SECS = [{ id: "s1", memo_id: "m1", n: 1, heading: "Every catalog course may be CPL-eligible",
      body: "First paragraph with <b>validated</b> prose.\n\nSecond paragraph.", citations: ["T5 \u00a755002"],
      citations_derived: false, revision_ns: [1, 2], authority: "existing regulation", confirm_note: null }];
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/gr_areas\?/.test(u) ? AREAS
        : /\/gr_revisions\?select=area_id,citations/.test(u) ? CROSS
        : /\/gr_revisions\?/.test(u) ? REVS : /\/gr_artifacts\?/.test(u) ? ARTS
        : /\/gr_memos\?/.test(u) ? MEMOS : /\/gr_memo_sections\?/.test(u) ? SECS : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_GR.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#gr-priorities-root .gx-item"), null, { timeout: 20000 });
  await page.waitForTimeout(300);
}

// Sierra Training as a reviewer sees it (S422 UI pass): signed out, the cobi sweep measures the
// First Light greeting over the sign-in note only. The seed holds a reviewer session (a JWT-shaped
// placeholder, never a real token), stubs the tab's six reads with synthetic rows (never a live
// row: the logs are gated), and opens the queue or the instructions editor.
async function seedSierraTraining(page, theme, state) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "sierra-training") location.hash = "sierra-training"; });
  await page.waitForFunction(() => !!window.CPL_SIERRA_TRAINING_TAB, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try {
      sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "seed." + "x".repeat(48) + ".seed", email: "reviewer@example.org" }));
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const day = (n) => new Date(Date.UTC(2026, 9, 18 - n, 17)).toISOString();
    const FEEDBACK = [
      { turn_id: 101, created_at: day(0), updated_at: day(0), page: null, audience: "faculty", rating: "down",
        note: "She named the wrong course for the paramedic license.", question: "Which courses does a paramedic license count toward at Riverside City College?",
        response: "Riverside City College awards credit for EMS 50 through its CPL policy.", status: "new" },
      { turn_id: 102, created_at: day(1), updated_at: day(1), page: null, audience: "student", rating: "up",
        note: null, question: "Can I get credit for my military training?", response: "Yes. Most colleges award credit for ACE-reviewed training.", status: "addressed" },
      { turn_id: 103, created_at: day(2), updated_at: day(2), page: null, audience: "counselor", rating: "down",
        note: "Too long for a counselor at the front desk.", question: "How does a veteran request CPL?", response: "A veteran starts with the college's CPL contact.", status: "new" },
    ];
    const TURNS = [
      { id: 201, session_id: "s-1", created_at: day(0), question: "Does welding certification count at Taft College?",
        response: "I don't have information about that program.", top_similarity: 0.21, topic_match: false, audience: "student" },
      { id: 202, session_id: "s-2", created_at: day(1), question: "What is CPL for nursing?", response: "Several colleges articulate the LVN license.",
        top_similarity: 0.71, topic_match: true, audience: "faculty" },
      { id: 203, session_id: "s-3", created_at: day(2), question: "Which colleges take the CompTIA A+ exam?",
        response: "I'm not sure which colleges do.", top_similarity: 0.33, topic_match: false, audience: "counselor" },
    ];
    const GUIDANCE = [
      { id: "g1", rule: "Call the program the CPL Initiative, never the MAP Initiative.", kind: "rule", surface: null, active: true,
        note: "Sam, 2026-07-03", created_by: "reviewer@example.org", created_at: day(30), updated_by: null, updated_at: day(30) },
      { id: "g2", rule: "When a college names a contact, give the contact before the policy.", kind: "rule", surface: "landing", active: false,
        note: null, created_by: "reviewer@example.org", created_at: day(5), updated_by: null, updated_at: day(5) },
    ];
    const RULES = [
      { key: "naming", body: "The platform is the MAP platform.", applies_when: null, sort_order: 1, active: true,
        memory_slug: null, updated_by: "reviewer@example.org", updated_at: day(3) },
    ];
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/sierra_feedback\?/.test(u) ? (/page=eq\.smoke/.test(u) ? [] : FEEDBACK)
        : /\/chat_interactions\?/.test(u) ? TURNS
        : /\/sierra_guidance\?/.test(u) ? GUIDANCE
        : /\/sierra_turn_review\?/.test(u) ? []
        : /\/sierra_rules\?/.test(u) ? RULES
        : /\/team_access\?/.test(u) ? [{ id: 1 }] : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200,
        headers: { "Content-Type": "application/json", "Content-Range": "0-0/0" } }));
      return real.apply(this, arguments);
    };
    window.CPL_SIERRA_TRAINING_TAB.activate();
  });
  await page.waitForFunction(() => !!document.querySelector("#sierra-training-root .sit-stat"), null, { timeout: 20000 });
  if (state === "guidance") {
    await page.evaluate(() => {
      const el = document.querySelector("#sierra-training-root textarea");
      if (el) { el.scrollIntoView(); el.focus(); }
    });
  }
  await page.waitForTimeout(300);
}

// Memory as a team-phrase holder sees it (S398 UI pass): signed out, the cobi sweep measures
// the lock and the masthead only. The seed holds a team phrase, stubs the tab's read with
// tests/cpl_memory.test.js's synthetic shapes (never a live row: the table is team-gated),
// then opens one state through the view's own controls: the Add form, a record's tools, or
// the Report view.
async function seedMemory(page, theme, state) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "memory") location.hash = "memory"; });
  await page.waitForFunction(() => !!window.CPL_MEMORY, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate((state) => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const ROWS = [
      { id: "11111111-1111-1111-1111-111111111111", slug: "pr1", kind: "procedure", status: "verified",
        title: "Change the generator", summary: "Change the generator, not the HTML",
        detail: "Edit excel_to_dashboard.py; keep index.html identical. See f1.", tags: ["dashboard"],
        source: "CLAUDE.md Rule 1", affects: ["excel_to_dashboard.py", "index.html"], related: ["f1"] },
      { id: "22222222-2222-2222-2222-222222222222", slug: "f1", kind: "fact", status: "verified",
        title: "Two HTMLs", summary: "index.html and CPL_Dashboard.html must stay identical",
        detail: "The workflow copies one to the other.", tags: ["dashboard"], source: "CLAUDE.md Rule 4",
        affects: ["index.html"], related: [] },
      { id: "33333333-3333-3333-3333-333333333333", slug: "o1", kind: "opportunity", status: "proposed",
        title: "Stale articulations", summary: "Systemwide stale-articulation signal",
        detail: "Flag articulations absent from the current catalog.", tags: ["ccr"],
        source: "methodology-filter-live-counts", affects: [], related: [] },
    ];
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      const body = /\/cpl_memory_log/.test(u) ? [] : /\/cpl_memory\?/.test(u) ? ROWS : null;
      if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_MEMORY.activate();
  }, state);
  await page.waitForFunction(() => !!document.querySelector("#memory-root .mem-list li"), null, { timeout: 20000 });
  await page.evaluate((state) => {
    if (state === "add") { const b = document.querySelector("#memory-root .mem-addbtn"); if (b) b.click(); }
    if (state === "entry") { const li = document.querySelector("#memory-root .mem-list li"); if (li) li.click(); }
    if (state === "report") window.CPL_MEMORY._setViewMode("report");
  }, state);
  const ready = { add: ".mem-form-actions", entry: ".rp-tools", report: ".mr-btn" }[state];
  await page.waitForFunction((sel) => !!document.querySelector("#memory-root " + sel), ready, { timeout: 20000 });
  await page.waitForTimeout(300);
}

// MAP Data Quality as a team-phrase holder sees it (S404 UI pass): signed out, the cobi
// sweep measures the lock only. The seed holds a team phrase, stubs the register's read with
// tests/map_data_quality.test.js's synthetic shapes (never a live row: the table is
// team-gated), and opens the list or the Add form through the tab's own seams.
async function seedMapDataQuality(page, theme, state) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "map-data-quality") location.hash = "map-data-quality"; });
  await page.waitForFunction(() => !!window.CPL_MAP_DQ, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate((state) => {
    try {
      localStorage.setItem("cpl_team_pass", "seed-phrase");
      localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString());
    } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const ROWS = [
      { id: "a1", title: "Chaffey batch blanks (Cx & exams)", category: "blank-fields", severity: "high",
        status: "open", description: "Blank Cx and standardized-exam fields on batch uploads.", expected: "Validate required fields.",
        example_records: "student IDs TBD", affected_count: 427, college: "Chaffey College", source_report: "View_StudentAggregatedValues" },
      { id: "a2", title: "Potential Student = Yes origin lost", category: "origin-attribution", severity: "medium",
        status: "reported", description: "A boolean collapses three origins.", expected: "RequestOrigin enum.",
        example_records: "", affected_count: null, college: "", source_report: "" },
      { id: "a3", title: "USMC JST duplicate exhibits", category: "duplication", severity: "low",
        status: "in_progress", description: "Two exhibits per course.", expected: "One exhibit per course.",
        example_records: "", affected_count: 12, college: "", source_report: "" },
      { id: "a4", title: "Old resolved thing", category: "other", severity: "low",
        status: "verified", description: "Was fixed.", expected: "", example_records: "", affected_count: null,
        college: "Foothill", resolution: "Fixed in MAP 2.1." },
    ];
    const real = window.fetch;
    window.fetch = function (url) {
      if (/\/map_data_quality\?/.test(String(url))) return Promise.resolve(new Response(JSON.stringify(ROWS), { status: 200, headers: { "Content-Type": "application/json" } }));
      return real.apply(this, arguments);
    };
    window.CPL_MAP_DQ.activate();
    window.CPL_MAP_DQ._setData(ROWS);
    if (state === "form") window.CPL_MAP_DQ._openForm(null);
  }, state);
  const ready = { list: ".mdq-card .mdq-card-actions", form: "form.mdq-form" }[state];
  await page.waitForFunction((sel) => !!document.querySelector("#mdq-root " + sel), ready, { timeout: 20000 });
  await page.waitForTimeout(300);
}

// College Identity's roster (S371 UI pass). The tab reads map_colleges (public) and
// map_college_contacts (reviewer or team phrase) live; with every read aborted the cobi
// sweep paints only the failed-read notice and the snapshot's findings. The seed stands in
// both reads with real map_colleges rows (each row shape the table draws: variants, a
// continuing-education arm, a partner with no MIS code, a placeholder code, suppressed
// sandbox rows) and contact names that raise a live whitespace and an unknown finding.
async function seedCollegeIdentity(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "college-identity") location.hash = "college-identity"; });
  await page.waitForFunction(() => !!window.CPL_COLLEGE_IDENTITY_TAB, null, { timeout: 20000 });
  // The tab's own first load (every read aborted) must finish before the stand-ins go in.
  await page.waitForFunction(() => {
    const st = window.CPL_COLLEGE_IDENTITY_TAB._state;
    return !st.loading && (st.live || st.error);
  }, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const row = (id, name, kind, variants, district, d, c, why, test) => ({ college_id: id, college_name: name,
      entity_kind: kind, is_test: !!test, variants: variants, district: district, mis_district_code: d,
      mis_college_code: c, mis_absent_why: why || null });
    const PARTNER = "A partner organization we host a CPL landing page for, not a California Community College. "
      + "No MIS code exists, and none should be invented.";
    const COLLEGES = [
      row(24, "Calbright College Non-Credit", "college", ["CALBRIGHT", "Calbright College"],
        "California Online Community College District", "X00", "X02",
        "not in the supplied Appendix A (searched CALBRIGHT); statewide online college, launched 2018"),
      row(9, "Chaffey College", "college", ["CHAFFEY", "Chaffey"], "Chaffey Community College District", "920", "921"),
      row(133, "Futuro Health", "partner", [], null, null, null, PARTNER),
      row(73, "Los Angeles Southwest College", "college", ["LA Southwest", "LA SWEST", "Southwest", "Southwest College", "LA Swest"],
        "Los Angeles Community College District", "740", "745"),
      row(4, "NORCO College - Syllabus Manager", "test", [], null, null, null, null, true),
      row(119, "San Diego College of Continuing Education", "continuing_education",
        ["San Diego Adult", "SAN DIEGO ADULT", "San Diego College of Continuing Education Credit", "San Diego Continuing Education"],
        "San Diego Community College District", "070", "076"),
      row(96, "San Diego City College", "college", ["SAN DIEGO CITY", "San Diego City"], "San Diego Community College District", "070", "071"),
      row(5, "Testing College", "test", [], null, null, null, null, true),
    ];
    const CONTACTS = [{ college: "Chaffey College" }, { college: "San Diego City " }, { college: "Example Unlisted College" }];
    // The short-name editor (S545): the live table, one short waiting for the daily run (Chaffey), and a reviewer
    // session so each row's Edit paints; the seed then opens one editor so its box, Save and Cancel are measured.
    const SHORTS = (window.CPL_COLLEGE_SHORT || []).map((r) => ({ canonical: r.canonical, short: r.canonical === "Chaffey College"
      ? "Chaffey Rancho" : r.short, short_caps: r.short_caps, aliases: r.aliases }));
    try { sessionStorage.setItem("cpl_sb", JSON.stringify({ access_token: "a11y.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.seed" })); } catch (e) { /* storage blocked */ }
    const json = (b) => Promise.resolve(new Response(JSON.stringify(b), { status: 200, headers: { "Content-Type": "application/json" } }));
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      if (/\/map_colleges\?/.test(u)) return json(COLLEGES);
      if (/\/map_college_contacts\?/.test(u)) return json(CONTACTS);
      if (/\/college_short_names\?select/.test(u)) return json(SHORTS);
      return real.apply(this, arguments);
    };
    const M = window.CPL_COLLEGE_IDENTITY_TAB;
    M._state.live = null; M._state.error = null; M._state.contacts = null;
    M.activate();
  });
  await page.waitForFunction(() => {
    const st = window.CPL_COLLEGE_IDENTITY_TAB._state;
    return !st.loading && st.live && st.live.length && document.querySelector("#college-identity-root .cid-t");
  }, null, { timeout: 20000 });
  await page.evaluate(() => {
    const b = document.querySelector('#college-identity-root [data-short-edit="San Diego City College"]');
    if (b) b.click();
  });
  await page.waitForTimeout(300);
}

async function seedMyCollegeReports(page, signin) {
  await page.evaluate(() => new Promise((res) => {
    if (window.CPL_FUNDING_TAB) return res();
    const s = document.createElement("script"); s.src = "cpl_funding.js"; s.onload = res; s.onerror = res;
    document.head.appendChild(s);
  }));
  await page.evaluate((signin) => {
    const M = window.CPL_COLLEGE_BRIEFING, root = document.getElementById("college-briefing-root");
    if (!M || !root) return;
    const N = { "Chaffey College": 9 };
    M._state.data = { colleges: Object.keys(N), summaryByName: {}, nameToId: N, raw: { nameToId: N },
      briefing: { unread: [], leads: [], programs: [], strategyTotal: 0, scenario: "Scenario 2", year: "1" } };
    M._state.scope = "college"; M._state.college = "Chaffey College"; M._state.open = { reports: true };
    const rep = (o) => Object.assign({ college_id: 9, college: "Chaffey", fiscal_year: "2026-27", withdrawn: false,
      reported_by: "Pat Lee", reported_on: "2026-10-15", c1000: 42000, c2000: 18500, c3000: 12250, c4000: 3100,
      c5000: 26000, c6000: 0, c7000: 0, c_indirect: 4800, recorded_at: "2026-10-16T00:00:00Z" }, o);
    if (signin) { M._state.myReports = "signedout"; M._state.myRows = null; }
    else {
      M._state.myReports = "ready"; M._state.myEmail = "coord@chaffey.edu";
      M._state.myRows = [rep({}), rep({ fiscal_year: "2027-28", withdrawn: true, c1000: 0, c2000: 0, c3000: 0, c4000: 0,
        c5000: 0, c_indirect: 0, reported_by: null, reported_on: null, recorded_at: "2027-09-21T00:00:00Z" })];
    }
    M.render(root);
  }, signin);
  await page.waitForTimeout(400);
}

// My College on one college's page (S370 UI pass). The cobi sweep opens the tab on its scope
// question, so the page a college reads, its figures, strategies, credentials and drafts, was
// never measured. The sweep aborts every read off the origin, so this stands in each Supabase
// read with the table's own shape (columns from information_schema, 2026-10-12) and invented
// figures: the tracker is public, so no real contact or student count is written here. Then it
// picks the college through the page's own scope and college controls, as a reader does, and
// opens every section.
async function seedMyCollegePage(page, theme) {
  await page.evaluate(() => { if (location.hash.replace(/^#/, "") !== "college-briefing") location.hash = "college-briefing"; });
  await page.waitForFunction(() => !!window.CPL_COLLEGE_BRIEFING, null, { timeout: 20000 });
  // The tab's own first load (every read aborted) must finish before the stand-ins go in, or
  // it lands after them and empties the college list (the motion check seeds 400 ms after load).
  await page.waitForFunction(() => {
    const st = window.CPL_COLLEGE_BRIEFING._state;
    return !st.loading && (st.data || st.error);
  }, null, { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
  await page.evaluate(() => {
    try { localStorage.setItem("cplFirstLight.seen.v1", new Date().toDateString()); } catch (e) { /* storage blocked */ }
    const x = document.querySelector(".cplfl-overlay.open #cplfl-close");
    if (x) x.click();
    const C = "Chaffey College", ID = 9;
    const CONFIG = { projects: {
      "cpl-implementation": { label: "CPL Implementation Funding", published: "Scenario 1",
        scenarios: { "Scenario 1": { yearPriorities: { "1": {
          "0": { share: 0.5, title: "Access", description: "Increase access.", metric: "Applied CPL Units measured in FTES",
                 strategies: ["Act on all JST credit recommendations in MAP", "Adopt or Adapt possible statewide credit recommendations"] },
          "1": { share: 0.3, title: "Institutionalize", description: "Institutionalize.", metric: "Transcribed CPL Units",
                 strategies: ["Complete Transcribe step in MAP for each student record with CPL"] },
          "2": { share: 0.2, title: "Outreach", description: "Reach students.",
                 strategies: ["Ensure a CPL Coordinator and/or Counselor is listed and responsive"] } } } } } } } };
    const COLLEGES = [{ college_id: ID, college_name: C, variants: ["Chaffey"] },
      { college_id: 12, college_name: "Cerritos College", variants: [] },
      { college_id: 81, college_name: "Mt. San Antonio College", variants: ["Mt. SAC"] }];
    const SUMMARY = [{ college_id: ID, students: 1200, suppressed: false, dormant_credits: 6000, articulated_waiting: 900,
      applied_credits: 15000, transcribed_credits: 450, built_at: "2026-10-01T00:00:00Z" }];
    const CONTACTS = [{ college: C, cpl_coordinator: "Pat Lee", cpl_coordinator_email: "coordinator@example.edu",
      cpl_counselor: "Jordan Cruz", cpl_counselor_email: "counselor@example.edu", landing_page_url: "https://example.edu/cpl" }];
    const roll = (t, types, s, pot, app, tr, ap, na) => ({ unified_title: t, cpl_types: types, students: s, students_suppressed: s == null,
      potential_units: pot, applied_units: app, transcribed_units: tr, apprenticeship_units: ap, rows_needs_action: na });
    const ROLLUP = [roll("AP U.S. History", ["Standardized Assessment"], 300, 1800, 1790, 6, 0, 0),
      roll("Army Basic Combat Training", ["Military Training"], 40, 320, 120, 0, 0, 12),
      roll("Electrician Apprenticeship (State of California)", ["Apprenticeship"], null, 96, 0, 0, 96, 3),
      roll("CompTIA Security+", ["Industry Certification"], 18, 54, 27, 0, 0, 2)];
    const ADOPTED = [{ unified_title: "AP U.S. History", cpl_types: ["Standardized Assessment"], statewide: true },
      { unified_title: "CompTIA Security+", cpl_types: ["Industry Certification"], statewide: false }];
    const POTENTIAL = [{ unified_title: "AP 2-D Art and Design", cpl_types: ["Credit By Exam", "Standardized Assessment"], statewide: false,
      ccc_rec: null, adopter_colleges: ["Cerritos College", "Mt. San Antonio College", "Norco College"] },
      { unified_title: "Emergency Medical Technician (EMT)", cpl_types: ["Industry Certification"], statewide: true,
        ccc_rec: "3 units EMS", adopter_colleges: ["Cerritos College"] }];
    const GOAL2 = [{ dest: "AREA", rows_n: 700, students: 650, suppressed: false, reason: null },
      { dest: "COURSE", rows_n: 5000, students: 1100, suppressed: false, reason: null }];
    const WAITING = [{ credit_rec: "3 semester units in Military Science", college_course: "MIL 1", course_type: "Course",
      sum_articulated_credits: 240, distinct_students: 80, withheld_recommendations: 0 },
      { credit_rec: "1 semester unit in Physical Education", college_course: "KIN 10", course_type: "Course",
        sum_articulated_credits: 60, distinct_students: null, withheld_recommendations: 2 }];
    // program_record_college_items' rows, one an item the college owns (S386).
    const ITEMS = [
      { program_title: "Welding Technology", control_number: "04755", award: "A.S. Degree", catalog_year: "2026-2027", checked: false,
        n: 1, kind: "Catalog and state file differ",
        text: "The catalog prints WELD 410 and WELD 413 for this program; the state's Program Course File does not list them." },
      { program_title: "Emergency Medical Technician", control_number: "20675", award: "Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units",
        catalog_year: "2026-2027", checked: true, n: 1, kind: "Catalog and state file differ",
        text: "The state's Program Course File lists EMS 10, which the catalog does not print for this program." }];
    const json = (b) => Promise.resolve(new Response(JSON.stringify(b), { status: 200, headers: { "Content-Type": "application/json" } }));
    const real = window.fetch;
    window.fetch = function (url) {
      const u = String(url);
      if (/\/cpl_funding_config\?/.test(u)) return json([{ config: CONFIG }]);
      if (/\/map_colleges\?/.test(u)) return json(COLLEGES);
      if (/\/map_college_credit_summary(_pub)?\?/.test(u)) return json(SUMMARY);
      if (/\/map_college_contacts(_pub)?\?/.test(u)) return json(CONTACTS);
      if (/\/map_credential_student_rollup\?/.test(u)) return json(ROLLUP);
      if (/\/chatbox_credentials\?adopter_colleges/.test(u)) return json(ADOPTED);
      if (/\/chatbox_credentials\?potential_colleges/.test(u)) return json(POTENTIAL);
      if (/\/map_college_goal2(_pub)?\?/.test(u)) return json(GOAL2);
      if (/\/map_college_cr_waiting_pub\?|\/map_college_cr_unit\?/.test(u)) return json(WAITING);
      if (/\/program_source_registry\?/.test(u)) return json([{ college: C }]);
      if (/\/program_record_college_items\?/.test(u)) return json(ITEMS);
      return real.apply(this, arguments);
    };
    const M = window.CPL_COLLEGE_BRIEFING, root = document.getElementById("college-briefing-root");
    M._state.data = null; M._state.error = null; M._state.scope = null; M._state.college = null;
    M.activate();
  });
  // Through the page's own controls, but not with the mouse: a pointer click turns off
  // :focus-visible for the focus the sweep moves later, and every ring reads as missing.
  await page.waitForSelector('#college-briefing-root [data-scope="college"]', { timeout: 20000 });
  await page.evaluate(() => document.querySelector('#college-briefing-root [data-scope="college"]').click());
  await page.waitForFunction(() => {
    const s = document.querySelector("#cb-college");
    return s && Array.from(s.options).some((o) => o.value === "Chaffey College");
  }, null, { timeout: 20000 });
  await page.evaluate(() => {
    const s = document.querySelector("#cb-college");
    s.value = "Chaffey College";
    s.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForTimeout(1200);
  // The drafts section paints from program_record_college_items (S386); a seed whose
  // stand-in read no longer matches the page's request would sweep a page without it.
  await page.waitForSelector("#college-briefing-root ul.cb-dr li", { state: "attached", timeout: 20000 });
  // Every section open, so the sweep measures what a reader can expand.
  await page.evaluate(() => {
    document.querySelectorAll("#college-briefing-root details").forEach((d) => { d.open = true; });
  });
  await page.waitForTimeout(300);
}

/* The same tab on every college: the three totals as open figures over the list they filter, the first in use. */
async function seedMyCollegeRollup(page, theme) {
  await seedMyCollegePage(page, theme);
  await page.evaluate(() => {
    const press = (sel) => document.querySelector("#college-briefing-root " + sel).click();
    press("[data-scope-clear]"); press('[data-scope="statewide"]'); press(".cb-roll > button");
  });
  await page.waitForTimeout(300);
}

/* ── The veteran map (S350: First Light, one builder, three targets) ─────────
   The pin exemption and the keyboard checks are shared by the page as a reader
   opens it, the same page dark, and the embedded layout COBI's Military
   Partnerships iframe opens (?embed=1). */
/* WCAG 2.2 SC 2.5.8 has an "Essential" and an "Equivalent" exception, and
   the map pins are both. A pin's position and size ENCODE geography: at a
   390px viewport the whole state is ~390px wide, so growing 159 markers to
   24px would make the Los Angeles basin one solid blob and MISSTATE where
   the colleges are. And every one of them is reachable another way.

   The exemption is not a skip. `equivalent` must exist and must itself pass
   the 24px floor, so if anyone ever deletes the directory lists — the thing
   that makes the pins optional — this stops being exempt and the run fails.
   Measured: 115 college rows + 44 installation rows at 362x28 on a phone. */
/* My CPL Story (Dec 8, 2026): Previous and Next are clipped to nothing until keyboard focus, then 36px (the approved
   design: the slideshow shows only Pause to a pointer). Clipped, they are no pointer target; the runner reads their
   1x1 box. The equivalent a pointer has is Pause, beside them, and the arrow keys step the slides. On a phone the
   page shows either a story or the closing slide, and the desktop-only "Scan for more stories" label gives way to
   "Read more stories". */
const STORY_STEP_EXEMPT = [{
  selector: "button#prev.ctl.aux, button#nextb.ctl.aux",
  reason: "Previous and Next are keyboard-only (clipped until focus, 36px focused; the arrow keys step slides)",
  equivalent: [{ sel: "footer button#pause", what: "Pause, the slideshow's pointer control" }],
}];
const STORY_MOBILE_SWAP = ["#cta", "#c", ".hero-visual", ".qd"];

const VETERAN_PIN_EXEMPT = [{
  selector: "#g-colleges .mk, #g-bases .mk",
  reason: "geographic pin — size and position are essential (SC 2.5.8 Essential)",
  /* `revealBy` is part of the claim, not a convenience: the equivalent
     route is behind a tab, so saying so is what makes the exemption
     checkable. A first cut asserted the lists directly, measured them
     while their panel was display:none, and reported the exemption broken
     — the honest failure, and the fix is to state the path. */
  equivalent: [
    { sel: "#list-col li", revealBy: '.tab[data-tab="colleges"]', what: "college directory" },
    { sel: "#list-base li", revealBy: '.tab[data-tab="bases"]', what: "installation directory" },
  ],
}];

/* Shape is not behaviour. tabindex on a <g> proves it can be focused; only
   pressing Enter proves it DOES anything. Every marker and every directory
   row was mouse-only before this run, so these are the checks that say the
   fix landed rather than that the attributes did. */
async function veteranMapChecks(page) {
  const out = [];
  out.push(await page.evaluate(() => {
    const mk = document.querySelector("#g-colleges .mk");
    if (!mk) return { name: "a college pin is focusable", ok: false, detail: "no marker found" };
    mk.focus();
    return {
      name: "a college pin is focusable and named",
      ok: document.activeElement === mk && !!mk.getAttribute("aria-label"),
      detail: "label=" + (mk.getAttribute("aria-label") || "(none)").slice(0, 46),
    };
  }));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  out.push(await page.evaluate(() => {
    const h = document.querySelector("#detail h2");
    return {
      name: "Enter on a pin renders that college's detail",
      ok: !!h && h.textContent.trim().length > 0,
      detail: h ? h.textContent.trim().slice(0, 40) : "detail pane still empty",
    };
  }));
  /* The row is a native button inside its list item (S494), so the browser's own
     Enter is what selects it: a real key press, not a synthetic keydown. */
  const focused = await page.evaluate(() => {
    const t = document.querySelector('.tab[data-tab="colleges"]');
    if (t) t.click();
    const d = document.querySelector("#detail h2");
    if (d) d.textContent = "";
    const b = document.querySelector("#list-col li button.row");
    if (!b) return null;
    b.focus();
    return document.activeElement === b;
  });
  if (focused === null) out.push({ name: "a directory row is operable", ok: false, detail: "no rows" });
  else {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(200);
    out.push(await page.evaluate((f) => {
      const h = document.querySelector("#detail h2");
      return {
        name: "a directory row is focusable and Enter selects it",
        ok: f && !!h && h.textContent.trim().length > 0,
        detail: "focusable=" + f + ", detail=" + (h ? h.textContent.trim().slice(0, 30) : "empty"),
      };
    }, focused));
  }
  return out;
}


/* The Knowledge Base portal (kb-portal/, the Knowledge Base tab's frame; S423). The page's
   module imports its sign-in client from esm.sh, which the sweep aborts, so it never leaves
   "Loading". The seed shows the view to measure the way render() would, and the reader's
   seed fills the nav and an article with the shapes a document draws (headings, a table,
   code, a quote) as synthetic text. */
async function seedKbPortal(page, view) {
  await page.evaluate((view) => {
    const $ = (id) => document.getElementById(id);
    for (const id of ["boot", "login", "portal"]) $(id).style.display = id === (view === "login" ? "login" : "portal") ? "" : "none";
    if (view === "login") return;
    $("session-box").style.display = "";
    $("session-email").textContent = "reviewer@example.org";
    $("nav").innerHTML = '<div class="nav-group"><div class="nav-group-label">Methodology</div>' +
      '<a class="nav-link active" href="#doc=methodology/one.md">How the harvest reads a catalog</a>' +
      '<a class="nav-link" href="#doc=methodology/two.md">The glossary</a></div>';
    $("doc-meta").innerHTML = '<a class="src-link" href="https://example.org/src">View source on GitHub</a>';
    $("doc").innerHTML = '<h1>How the harvest reads a catalog</h1><p>A synthetic paragraph with <a href="#x">a link</a> and <code>inline code</code>.</p>' +
      '<h2>Section</h2><blockquote>A quoted line.</blockquote><pre><code>python3 kb/example.py</code></pre>' +
      '<table><thead><tr><th scope="col">Term</th><th scope="col">Meaning</th></tr></thead><tbody><tr><td>CPL</td><td>Credit for prior learning</td></tr></tbody></table>';
    if (view === "composer") {
      $("composer-overlay").style.display = "";
      $("composer-status").style.display = "";
      $("composer-status").textContent = "Formatted from your draft. Review it, then choose Open in GitHub to commit.";
      $("composer-status").className = "status-banner success";
    }
  }, view);
}

/* The Adult Ed page in one of its states: the list in, Light or Dark, then what the state needs. */
const ADULT_ED = "library/adult-ed-cpl-starting-points/index.html";
const ADULT_ED_VIEWS = [{ hash: "adopt", name: "All credentials" }, { hash: "build", name: "No CPL yet" }, { hash: "noncredit", name: "College noncredit" }, { hash: "method", name: "Method and sources" }];
async function seedAdultEd(page, theme, then) {
  await page.waitForSelector("#panels .panel", { timeout: 20000 });
  if (theme === "dark") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  if (then) await then(page);
}
// A question of the page's own (Sierra's panel hands it one, so nothing is sent to her): the list follows it, the credential's
// training sites open below, and the first one's panel opens beside them with its links.
async function adultEdAsked(page) {
  await page.waitForFunction(() => window.CPL_PATHWAYS_SAY && window.CPL_SIERRA_HEARD, null, { timeout: 20000 });
  await page.evaluate(() => window.CPL_SIERRA_HEARD(document.getElementById("ask-q").placeholder));
  await page.waitForSelector("#asked:not([hidden])", { timeout: 5000 });
  await page.evaluate(() => document.querySelector(".qt button[data-qfam]").click());
  await page.waitForSelector("#bars .rowbtn", { timeout: 5000 });
  await page.evaluate(() => document.querySelector("#bars .rowbtn").click());
  await page.waitForSelector('#side:not([hidden]) a[href*="#cpl-pathways/"]', { timeout: 5000 });
}

// The masthead as every page's is measured, once the list the seed opened is shut.
async function adultEdMasthead(page) {
  await page.waitForSelector(".cpl-band.cpl-band-below", { timeout: 20000 }); await page.click("[data-cplh-links]");
  return mastheadChecks(page);
}
/* The top of the Adult Ed page (Sam, 2026-12-31: COBI's blue masthead): the band stands behind the masthead's whole height in
   whatever room a panel leaves the view, on one line of words or two; and one Ask Sierra at a time, her button waiting while the
   question line is in sight. Her own bar is opened here, so this runs before the keyboard run puts a stand-in for it. */
async function adultEdTopChecks(page) {
  const out = [], say = (name, ok, detail) => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) }), rest = () => page.waitForTimeout(250);
  const top = () => page.evaluate(() => { const m = document.querySelector(".cpl-band-mast"), r = m.getBoundingClientRect(), w = [...m.querySelectorAll(".cplh-in :is(a,button):not(.cplh-panel *)")].map((e) => e.getBoundingClientRect()), tops = w.map((x) => x.top).sort((a, b) => a - b);
    return { room: Math.round(r.width), masthead: r.height, band: parseFloat(getComputedStyle(document.querySelector(".cpl-band-below")).borderTopWidth), lines: 1 + tops.filter((y, i) => i && y - tops[i - 1] > 12).length, inside: w.every((x) => x.left >= 0 && x.right <= r.right + 0.5 && x.bottom <= r.bottom - 8 && x.top >= r.top + 8) }; });
  const her = () => page.evaluate(() => { const c = document.getElementById("sbar-chip"), l = document.getElementById("ask-form").getBoundingClientRect(); return { button: !!c && c.getClientRects().length > 0, line: l.bottom > 0 && l.top < innerHeight }; });
  const close = (q) => page.evaluate((s) => document.querySelector(s).click(), q);
  await page.waitForSelector(".cpl-band.cpl-band-below", { timeout: 20000 }); await page.waitForSelector("#sbar-chip", { state: "attached", timeout: 20000 });
  await page.setViewportSize({ width: 1280, height: 900 }); await page.evaluate(() => scrollTo(0, 0)); await rest();
  const steps = [await her()]; await page.evaluate(() => scrollTo(0, document.getElementById("ask-form").getBoundingClientRect().bottom + scrollY + 20)); await rest(); steps.push(await her());
  await page.evaluate(() => scrollTo(0, 0)); await rest(); steps.push(await her());
  say("one Ask Sierra at a time: her button waits while the question line is in sight, shows past it, and waits again", steps.every((s) => s.button !== s.line) && steps.map((s) => +s.button).join("") === "010", steps);
  const seen = {}; seen["1280"] = await top();
  await page.evaluate(() => { location.hash = "noncredit"; }); await rest(); await page.evaluate(() => document.querySelector(".nct button[data-ncc]").click()); await rest(); seen["1280, a panel"] = await top();
  await page.focus("#grip"); for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowLeft"); await rest(); seen["1280, the panel at its widest"] = await top();
  await close("#side-close"); await page.setViewportSize({ width: 1440, height: 900 }); await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await rest(); await page.click("#sbar-chip"); await page.waitForSelector("html.sbar-open", { timeout: 5000 });
  await page.evaluate(() => scrollTo(0, 0)); await rest(); seen["1440, her bar"] = await top();
  await page.evaluate(() => document.querySelector(".nct button[data-ncc]").click()); await rest(); seen["1440, her bar and a panel"] = await top();
  await page.setViewportSize({ width: 1200, height: 900 }); await rest(); seen["1200, her bar and a panel"] = await top();
  say("the band stands behind the masthead's whole height in the room each open panel leaves, one line of words or two", Object.values(seen).every((s) => Math.abs(s.masthead - s.band) < 0.5 && s.lines <= 2 && s.inside) && new Set(Object.values(seen).map((s) => s.lines)).size === 2, seen);
  const size = () => page.evaluate(() => Math.round(document.getElementById("side").getBoundingClientRect().width)), was = await size(); await page.focus("#grip"); await page.keyboard.press("ArrowRight"); await rest();
  const is = await size(); say("a panel made wider than the room her bar leaves narrows at the first press", is === was - 40, `${was}px, then ${is}px`);
  // Her bar closed with the line in sight, then with her button in the line's place: the keyboard is never left on nothing.
  const at = () => page.evaluate(() => { const a = document.activeElement; return a ? a.id || a.className || a.tagName : ""; });
  await close("#side-close"); await rest(); await page.evaluate(() => scrollTo(0, 0)); await rest(); await page.focus(".sbar-close"); await page.keyboard.press("Enter"); await rest(); const high = [await at(), await her()];
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await rest(); await page.focus("#sbar-chip"); await page.keyboard.press("Enter"); await rest(); await page.focus(".sbar-close"); await page.keyboard.press("Enter"); await rest(); const low = await at();
  await page.evaluate(() => scrollTo(0, 0)); await rest(); const held = [await at(), await her()]; await page.evaluate(() => document.activeElement.blur()); await rest(); const left = await her();
  say("her bar, closed at the top of the page, hands the keyboard to the line's own Ask; her button keeps it until the keyboard moves on", /\bask-go\b/.test(high[0]) && high[1].line && !high[1].button && low === "sbar-chip" && held[0] === "sbar-chip" && held[1].button && left.line && !left.button, { high, low, held, left });
  await page.setViewportSize({ width: 1024, height: 900 }); await page.evaluate(() => { location.hash = "adopt"; document.activeElement.blur(); scrollTo(0, 0); }); await rest();
  return out;
}

/* The Adult Ed page's keyboard run (S857): what each key must do, measured on the page as it loads at 1024px. */
async function adultEdKeyboardChecks(page) {
  const out = [];
  const live = () => page.evaluate(() => (document.getElementById("live") || {}).textContent || "");
  const sel = () => page.evaluate(() => { const t = document.querySelector('#tabs [aria-selected="true"]'); return { id: t && t.id, focus: document.activeElement && document.activeElement.id }; });
  await page.focus("#tab-adopt");
  await page.keyboard.press("ArrowRight"); await page.waitForTimeout(250);
  let s = await sel();
  out.push({ name: "ArrowRight moves the selected tab and focus together", ok: s.id === "tab-browse" && s.focus === "tab-browse", detail: `selected ${s.id}, focus ${s.focus}` });
  await page.keyboard.press("End"); await page.waitForTimeout(250); s = await sel();
  out.push({ name: "End selects the last tab", ok: s.id === "tab-noncredit" && s.focus === "tab-noncredit", detail: `selected ${s.id}` });
  await page.keyboard.press("Home"); await page.waitForTimeout(250); s = await sel();
  out.push({ name: "Home selects the first tab", ok: s.id === "tab-adopt", detail: `selected ${s.id}` });
  await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(250); s = await sel();
  out.push({ name: "ArrowLeft wraps to the last tab", ok: s.id === "tab-noncredit", detail: `selected ${s.id}` });
  await page.keyboard.press("Enter"); await page.waitForTimeout(400);
  let said = await live();
  out.push({ name: "Enter on College noncredit opens it and announces the count", ok: /College noncredit: \d+ colleges?/.test(said) && !!(await page.$(".nct")), detail: `live "${said}"` });
  const nonc = await page.evaluate(() => { const b = document.querySelector(".nct button[data-ncc]"); b.focus(); return b.dataset.ncc; });
  await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  let side = await page.evaluate(() => ({ open: !document.getElementById("side").hidden, title: document.getElementById("side-title").textContent, focus: document.activeElement && document.activeElement.id }));
  out.push({ name: "Enter on a college opens its programs in the side bar, focus on Close", ok: side.open && side.title === nonc && side.focus === "side-close", detail: `open=${side.open}, title "${side.title}", focus ${side.focus}` });
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  side = await page.evaluate(() => !document.getElementById("side").hidden);
  out.push({ name: "Escape closes the side bar", ok: !side, detail: `open=${side}` });
  await page.selectOption("#region", "Los Angeles"); await page.waitForTimeout(500);
  said = await live();
  out.push({ name: "Picking a region announces the narrowed list", ok: /Los Angeles/.test(said), detail: `live "${said}"` });
  await page.selectOption("#region", ""); await page.evaluate(() => document.getElementById("tab-adopt").click()); await page.waitForTimeout(400);
  const more = await page.evaluate(() => { const m = document.querySelector(".qt details.more summary"); if (!m) return null; m.focus(); return m.textContent; });
  if (more === null) out.push({ name: "an \"and N more\" list is on the queue", ok: false, detail: "none found" });
  else {
    await page.keyboard.press("Enter"); await page.waitForTimeout(400);
    const st = await page.evaluate(() => ({ open: document.querySelector(".qt details.more").open, live: document.getElementById("live").textContent }));
    out.push({ name: "Enter opens an \"and N more\" list and announces it", ok: st.open && /^Showing /.test(st.live), detail: `open=${st.open}, live "${st.live}"` });
  }
  // The filters (Sam, 2026-12-31: "align the search box with other filters", "make filter chips same corner style as filter drop
  // downs"): one line, one height and one corner, the chips' too; on a narrower screen the rows still match.
  const box = (id) => page.evaluate((i) => { const e = document.getElementById(i), r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), same: Math.round(r.height) + "px, corner " + getComputedStyle(e).borderTopLeftRadius }; }, id);
  for (const width of [1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(250);
    const b = []; for (const id of ["q", "site", "region", "sector", "kind", "seg"]) b.push(await box(id));
    const lines = new Set(b.map((x) => x.top + "-" + x.bottom)).size, looks = [...new Set(b.map((x) => x.same))];
    out.push({ name: `${width}px: the search stands with the five pickers, one height and one corner` + (width > 1024 ? ", on one line" : ""), ok: looks.length === 1 && (width > 1024 ? lines === 1 : lines > 1), detail: `${lines} line(s); ${looks.join(" | ")}` });
  }
  await page.evaluate(() => { location.hash = "browse"; }); await page.waitForTimeout(300);
  const chips = await page.evaluate(() => [...new Set([...document.querySelectorAll(".tag, .badge")].map((e) => getComputedStyle(e).borderTopLeftRadius))].concat(getComputedStyle(document.getElementById("site")).borderTopLeftRadius));
  out.push({ name: "a chip has the pickers' corner", ok: chips.length === 2 && chips[0] === chips[1], detail: chips.join(" | ") });
  // The question line by keyboard, with her bar stood in for, so nothing is sent.
  await page.evaluate(() => { window.CPL_SIERRA_BAR = { ask: (q) => { window.__asked = q; } }; });
  await page.focus("#ask-q"); await page.keyboard.type("I have an EMT certificate"); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
  const a = await page.evaluate(() => ({ asked: window.__asked, tab: document.querySelector('#tabs [aria-selected="true"]').id, q: document.getElementById("q").value, line: !document.getElementById("asked").hidden }));
  out.push({ name: "Enter in Ask Sierra asks her and lists what the question names", ok: a.asked === "I have an EMT certificate" && a.tab === "tab-adopt" && a.q === "EMT" && a.line, detail: JSON.stringify(a) });
  // The narrowest the list gets on a wide screen: her bar and a panel both open. A stacked row is as tall as its column's name,
  // which takes two lines there, so no name runs into the next.
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.evaluate(() => { const d = document.documentElement; d.style.setProperty("--sierra-bar-w", "420px"); d.classList.add("sbar-open");
    document.getElementById("asked-clear").click(); document.querySelector("#panels .qt button[data-qfam]").click(); document.querySelector("#bars .rowbtn").click(); });
  await page.waitForTimeout(400);
  const rows = await page.evaluate(() => { const names = [...document.querySelectorAll("#panels .qt tbody td, #bars tbody td")].map((td) => [td, parseFloat(getComputedStyle(td, "::before").height)]).filter((x) => x[1] > 0);
    return { room: Math.round(document.querySelector(".work").clientWidth), names: names.length, two: names.filter((x) => x[1] > 30).length, over: names.filter((x) => x[1] > x[0].clientHeight).length }; });
  out.push({ name: "1200px, her bar and a panel open: each stacked row holds its column's name", ok: rows.room <= 420 && rows.two > 0 && rows.over === 0, detail: JSON.stringify(rows) });
  // The two edges a reader can move by keyboard, each a separator that says its size.
  const edge = (q) => page.evaluate((sel) => { const e = document.querySelector(sel), r = e.parentNode.getBoundingClientRect(); return { role: e.getAttribute("role"), now: +e.getAttribute("aria-valuenow"), size: Math.round(sel === "#grip" ? r.width : r.height) }; }, q);
  for (const [q, key, name] of [["#grip", "ArrowRight", "ArrowRight on the panel's edge narrows it"], ["#bars .vgrip", "ArrowDown", "ArrowDown on a list's edge makes it taller"]]) {
    const was = await edge(q); await page.focus(q); await page.keyboard.press(key); await page.waitForTimeout(150); const is = await edge(q);
    out.push({ name: name + ", and its value says so", ok: is.role === "separator" && Math.abs(is.now - is.size) <= 1 && (key === "ArrowDown" ? is.size > was.size : is.size < was.size), detail: `${was.size}px, then ${is.size}px, said ${is.now}` });
  }
  return out;
}

module.exports = {
  /* Served over http from the repo root — same-origin is load-bearing, not
     tidiness; the engine header says why. */
  root: ".",

  /* The default sweep. 560/561 straddle the single-column breakpoint the
     presentation rules name, so a rule that fires one pixel late shows up. */
  widths: [320, 360, 390, 430, 560, 561, 768, 1024, 1440],

  /* Sheets this project links from another origin. CORS makes them unreadable
     to the reduced-motion check, which FAILS on an unreadable sheet rather than
     quietly seeing less of the page — so the ones that will never be readable
     are named here, with why, instead of being silently tolerated. Anything not
     on this list still fails. */
  crossOriginSheets: [
    { match: "fonts.googleapis.com", why: "web font faces only — declares no animation" },
  ],

  /* In the dark a word is white or gray, never blue (Sam, January 1, 2027: "the blue font doesn't look good to me, better to have it white...").
     An edge, a ring, a bar and a fill keep the blue, and so does a navy word on a light patch. */
  noBlueWordsInDark: true,

  targets: {

  /* ── Sierra, the public page (the 2026-10-08 redesign, after america.gov) ──
     Two views on one page: arriving (a greeting, a First Light painting with the
     question bar on its top edge) and asking (the conversation in a centered
     column on paper, the bar docked). Each is measured in light and in dark,
     because a token swap is not a proof (see "COBI, dark" below).
     Nothing may vanish at any width. */
  sierra: {
    file: "sierra/index.html",
    title: "Sierra (public CPL assistant), arriving",
    keyboard: async (page) => sierraArrivingChecks(page),
  },
  "sierra-dark": {
    file: "sierra/index.html",
    title: "Sierra, arriving, dark",
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")),
    keyboard: async (page) => sierraArrivingChecks(page),
  },
  /* The first Ask sends at once (Sam, Open Asks Sheet 136 card 2, "infer", 2026-10-27): she
     reads who is asking from the question, so nothing holds it. */
  "sierra-who": {
    file: "sierra/index.html",
    title: "Sierra, the first Ask",
    seed: (page) => seedSierraFirstAsk(page, "light"),
    keyboard: async (page) => {
      // Her service is out of reach here, so this view is also a question that gets no answer (Sam, 2026-12-29).
      await page.waitForSelector(".s-again", { timeout: 5000 }).catch(() => {});
      return page.evaluate(() => {
        const view = document.body.getAttribute("data-view"), mine = document.querySelector("#s-log .s-user");
        const again = document.querySelector("#s-log .s-again"), says = again ? again.parentNode.textContent : "";
        return [{ name: "the first Ask sends at once: the conversation opens with the question",
          ok: view === "asking" && !!mine,
          detail: `view=${view}, question in the log=${!!mine}` },
        { name: "a question that gets no answer says so, and Try again is a 24-pixel target",
          ok: !!again && again.getBoundingClientRect().height >= 24 && /I couldn.t /.test(says),
          detail: says || "no Try again in the log" }];
      });
    },
  },
  "sierra-who-dark": {
    file: "sierra/index.html",
    title: "Sierra, the first Ask, dark",
    widths: [390, 1280],
    seed: (page) => seedSierraFirstAsk(page, "dark"),
  },
  "sierra-asking": {
    file: "sierra/index.html",
    title: "Sierra, a conversation",
    seed: (page) => seedSierraConversation(page, "light"),
    keyboard: async (page) => sierraAskingChecks(page),
  },
  "sierra-asking-dark": {
    file: "sierra/index.html",
    title: "Sierra, a conversation, dark",
    seed: (page) => seedSierraConversation(page, "dark"),
    keyboard: async (page) => sierraAskingChecks(page),
  },
  "veteran-map": {
    file: "veteran-sprint-map/ca_cpl_map_selfcontained.html",
    title: "Veteran Sprint map (colleges x installations)",
    mayHideBelow: [],
    targetSizeExempt: VETERAN_PIN_EXEMPT,
    keyboard: async (page) => veteranMapChecks(page),
  },
  "veteran-map-dark": {
    file: "veteran-sprint-map/ca_cpl_map_selfcontained.html",
    title: "Veteran Sprint map, dark",
    mayHideBelow: [],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")),
    targetSizeExempt: VETERAN_PIN_EXEMPT,
    keyboard: async (page) => veteranMapChecks(page),
  },
  /* COBI's iframe opens the page with ?embed=1: above 980px it fills the frame as
     one column with its h1 and lede for the screen reader only. The harness's
     900px height sits inside the frame's range (calc(100vh - 170px), 700 up). */
  "veteran-map-embed": {
    file: "veteran-sprint-map/ca_cpl_map_selfcontained.html",
    query: "?embed=1",
    title: "Veteran Sprint map, embedded in COBI",
    mayHideBelow: [],
    targetSizeExempt: VETERAN_PIN_EXEMPT,
    keyboard: async (page) => veteranMapChecks(page),
  },

  /* ── COBI, the monolith ──────────────────────────────────────────────────
     37 tab panes behind hash routes in one document, and the reason this whole
     file exists. Sam, 2026-09-04: "I can't seem to get claude.md or memory to
     reliably enforce this when we are building day to day and I often forget to
     remind you." A rule states a standard; only a measurement detects a
     violation — so the standard gets an instrument, and the instrument covers
     EVERY view rather than the one somebody remembered to name.

     The routes are read from the nav at runtime (tabs.js derives its own
     VALID_TABS the same way, from the same buttons), so this entry never goes
     stale. Two widths, not nine: a 38-route target at nine widths is a
     ten-minute run nobody starts, and a breakpoint that breaks breaks on a
     phone. The nine-width sweep stays available per target for the pages where
     one pixel matters. */
  cobi: {
    file: "index.html",
    title: "COBI — every tab in the monolith",
    /* No explicit routes: `dashboard` is a nav button like every other tab, so
       discovery already returns it. Listing it here as `hash: ""` produced a
       SECOND route with the same name — see the dedupe note in the engine. */
    discover: { selector: "nav.cpl-tabs .cpl-tab[data-tab]", attr: "data-tab" },
    widths: [390, 1440],
    seed: (page) => seedFront(page),
    mayHideBelow: [
      /* The rail collapses to a drawer below the sidebar breakpoint and the
         drawer button opens it — a duplicate affordance, not a lost one. */
      ".cpl-sidebar", ".cpl-sidebar *",
      /* Tab panes are display:none by definition: 36 of the 37 are hidden at
         every moment, and the router is what hides them, not a breakpoint. */
      ".cpl-tab-pane", ".cpl-tab-pane *",
    ],
  },

  /* ── COBI, dark ──────────────────────────────────────────────────────────
     The same 38 routes with the theme switched. It is a SEPARATE target, not a
     width of `cobi`, because the two themes fail differently and a merged run
     could not say which one a finding belongs to.

     ⚠️ IT EXISTS BECAUSE A TOKEN SWAP IS NOT A PROOF. The dark palette reuses
     SkyView's measured values, so the CHROME is known-good — but every surface
     that reached for a raw hex instead of a token stays light-on-dark, and no
     amount of reading the palette finds those. This target is what turns "dark
     mode ships" into a number.

     Seeded through the control's own API rather than by writing localStorage
     and reloading: CPL_THEME.set() is the exact path the header uses, so the
     measurement exercises the shipped code rather than a fixture of it. */
  "cobi-dark": {
    file: "index.html",
    title: "COBI — every tab, dark",
    discover: { selector: "nav.cpl-tabs .cpl-tab[data-tab]", attr: "data-tab" },
    widths: [390, 1440],
    seed: (page) => seedFront(page, "dark"),
    mayHideBelow: [
      ".cpl-sidebar", ".cpl-sidebar *",
      ".cpl-tab-pane", ".cpl-tab-pane *",
    ],
  },

  /* ── COBI's front (cobi_front.js, 2026-12-28) ───────────────────────────
     What COBI opens with, and what every target here that opens COBI measures its view under. These measure the front
     itself: Today with its parts open, and two views under the short band. Below 900px the words of the header give way
     to the four at the foot of the window, which open the same panels. */
  "cobi-links": {
    file: "index.html",
    title: "COBI's header: Resource Links, open",
    routes: [{ hash: "dashboard/figures", name: "links" }],
    widths: [1024, 1440],
    settle: 1200,
    routeSettle: 400,
    seed: async (page) => { await seedFront(page, "light"); await pressWords(page, ["Resource Links"]); },
    mayHideBelow: FRONT_HIDES,
  },
  "cobi-what-is-cpl": {
    file: "index.html",
    title: "COBI's header: What is CPL? and the common terms",
    routes: [{ hash: "dashboard/figures", name: "links" }],
    widths: [1024, 1440],
    settle: 1200,
    routeSettle: 400,
    seed: async (page) => { await seedFront(page, "light"); await pressWords(page, ["Resource Links", "What is CPL?"]); },
    mayHideBelow: FRONT_HIDES,
  },
  "cobi-what-is-cpl-dark": {
    file: "index.html",
    title: "COBI's header: What is CPL?, dark",
    routes: [{ hash: "dashboard/figures", name: "links" }],
    widths: [1440],
    settle: 1200,
    routeSettle: 400,
    seed: async (page) => { await seedFront(page, "dark"); await pressWords(page, ["Resource Links", "What is CPL?"]); },
    mayHideBelow: FRONT_HIDES,
  },
  /* The device set to dark and no theme picked: COBI follows the device and leaves data-theme off, so nothing on the page's root
     says dark. Escape leaves COBI's own list open, with the word pressed; Close shuts both. */
  "cobi-what-is-cpl-device": {
    file: "index.html",
    title: "COBI's header: What is CPL?, on a dark device with no theme picked",
    routes: [{ hash: "dashboard/figures", name: "links" }],
    widths: [1440],
    settle: 1200,
    routeSettle: 400,
    seed: async (page) => { await page.emulateMedia({ colorScheme: "dark" }); await seedFront(page); await pressWords(page, ["Resource Links", "What is CPL?"]); },
    keyboard: (page) => cplWindowChecks(page, ["What is CPL?", "What is CPL?", "Resource Links"]),
    mayHideBelow: FRONT_HIDES,
  },
  "cobi-what-is-cpl-phone": {
    file: "index.html",
    title: "COBI on a phone: What is CPL? and the common terms",
    routes: [{ hash: "dashboard/figures", name: "links" }],
    widths: [320, 390],
    settle: 1200,
    routeSettle: 400,
    seed: async (page) => { await page.setViewportSize({ width: 390, height: 844 }); await seedFront(page, "light"); await pressWords(page, ["Views", "Resource Links", "Common terms"]); },
    mayHideBelow: FRONT_HIDES,
  },
  "cobi-front": {
    file: "index.html",
    title: "COBI's front: the sky, the menu and Today",
    routes: [{ hash: "", name: "today" }, { hash: "dashboard/figures", name: "figures" }, { hash: "dashboard/path", name: "path" }, { hash: "implementation-funding", name: "a view" }, { hash: "our-process", name: "a short view" }],
    widths: [320, 390, 768, 1024, 1440],
    settle: 1200,
    routeSettle: 400,
    seed: (page) => seedFront(page, "light"),
    keyboard: cobiFrontChecks,
    mayHideBelow: FRONT_HIDES,
  },
  "cobi-front-dark": {
    file: "index.html",
    title: "COBI's front, dark",
    routes: [{ hash: "", name: "today" }, { hash: "dashboard/figures", name: "figures" }, { hash: "implementation-funding", name: "a view" }],
    widths: [390, 1440],
    settle: 1200,
    routeSettle: 400,
    seed: (page) => seedFront(page, "dark"),
    mayHideBelow: FRONT_HIDES,
  },
  /* The range as bars by district, with every college's name under its bar. */
  ...Object.fromEntries(["light", "dark"].map((th) => [`cobi-front-bars${th === "dark" ? "-dark" : ""}`, {
    file: "index.html",
    title: `COBI's front: the colleges as bars, with every name${th === "dark" ? ", dark" : ""}`,
    routes: [{ hash: "", name: "bars" }],
    widths: th === "dark" ? [390, 1440] : [320, 390, 768, 1024, 1440],
    settle: 1200,
    seed: (page) => seedFront(page, th, "", ["names", "bars"]),
    mayHideBelow: FRONT_HIDES,
  }])),
  /* The front before it, at ?front=old for one week after the switch (December 28, 2026). One target keeps its header, side
     menu and large cards measured until the pull request that retires them, which takes this target with it. */
  "cobi-old-front": {
    file: "index.html",
    query: "?front=old",
    title: "COBI's old front: the header, the side menu and the large cards",
    routes: [{ hash: "dashboard", name: "dashboard" }, { hash: "implementation-funding", name: "a view" }],
    widths: [390, 1440],
    seed: seedOldFront,
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* The panels of its header, open: every view with a line on each, the sites, the account with the live controls, and every line of
     the week. */
  ...Object.fromEntries([["all", "every view"], ["site", "the sites"], ["me", "the account"], ["week", "this week in the colleges"]].flatMap(([k, says]) => ["light", "dark"].map((th) => [`cobi-front-${k}${th === "dark" ? "-dark" : ""}`, {
    file: "index.html",
    title: `COBI's front: ${says} open${th === "dark" ? ", dark" : ""}`,
    routes: [{ hash: "", name: says }],
    widths: [390, 1024, 1440],
    settle: 1200,
    seed: (page) => seedFront(page, th, k),
    mayHideBelow: FRONT_HIDES,
  }]))),
  /* College Collections keeps one row of that header over its own band: the way back, Resource Links and the account (December 31, 2026).
     The row on the band, then each of the two panels open from it (on a phone the account opens from the foot of the window). */
  ...Object.fromEntries([["", "the way back over its band"], ["links", "Resource Links open"], ["me", "the account open"]].flatMap(([k, says]) => ["light", "dark"].map((th) => [["cobi-collections", k, th === "dark" && th].filter(Boolean).join("-"), {
    file: "index.html",
    title: `COBI's row on College Collections: ${says}${th === "dark" ? ", dark" : ""}`,
    routes: [{ hash: "commons/lists/subjects", name: says }],
    widths: k || th === "dark" ? [390, 1440] : [320, 390, 768, 1024, 1440],
    settle: 1200,
    routeSettle: 400,
    seed: (page) => seedCollectionsRow(page, th, k),
    ...(k ? {} : { keyboard: (page) => collectionsRowChecks(page, th) }),
    mayHideBelow: FRONT_HIDES,
  }]))),

  /* ── The Common SUBJ explainer (2026-11-04) ─────────────────────────────
     Linked from the Common Subjects Reference's page ("What a Common SUBJ is"). */
  "common-subj-explainer": {
    file: "prototype/common_subj_explainer.html",
    title: "The Common SUBJ: a plain-words explanation",
    routes: [{ hash: "", name: "page" }],
    widths: [320, 390, 768, 1440],
  },

  /* ── SkyView ─────────────────────────────────────────────────────────────
     The built artifact, not its prototype/ccr_atlas_v1.html source: what ships
     is what gets measured. It opens full-window from the CCR side menu, so it
     is a first-class view even though it lives under prototype/. */
  skyview: {
    file: "prototype/skyview.html",
    title: "SkyView — the Common Course Reference as a map",
    /* The hash names the view (ccr_universe.js __ccrRoute): the map alone,
       the map with its panes, and the workspace's three toggles. */
    routes: [
      { hash: "skyview", name: "skyview" },
      /* The CPL face (Sam's rulings, 2026-09-07): the same map, named by the
         credential that reaches each point, with its coverage line and the
         two new controls in the row. */
      { hash: "skyview/cpl", name: "skyview-cpl" },
      /* Where the reader stands (Sam's rulings, 2026-09-07): #skyview is the
         Sky — the view that opens — and these are the Globe and the flat Map,
         one click away in the row. */
      { hash: "globe", name: "globe" },
      { hash: "map", name: "map" },
      { hash: "comprehensive", name: "comprehensive" },
      { hash: "disciplines", name: "disciplines" },
      { hash: "subjects", name: "subjects" },
      { hash: "esl", name: "esl" },
      { hash: "how", name: "how" },
      /* The course outline of record (Sam's ruling, 2026-09-06). A real id, not
         a placeholder: the layers render from the member roster and the
         description shards, so a route naming nothing measures an error page. */
      { hash: "outline/WELD M1109", name: "outline" },
      /* One discipline's work surface — the view double-click used to strand
         the reader in, now routable. */
      { hash: "work/Welding", name: "work" },
    ],
    widths: [390, 768, 1440],
    mayHideBelow: [
      // The detail panel opens hidden by design (Sam, 2026-09-04: "I want all
      // the real estate for the universe view") and the legend is foldable.
      ".u-inspector", ".u-inspector *", ".u-foot", ".u-foot *",
      // ⭐ The control row folds behind the word Controls below 1100px (Sam,
      // 2026-09-09: "It now takes up half the screen"). The harness is right
      // that a panel present at 1440px and absent at 390px is normally a page
      // silently losing a control — the difference here is that it is REACHABLE,
      // by a button in the row that says so and carries aria-controls="u-bar".
      // Declared rather than worked around: tests/ccr_skyview_mobile_row.test.js
      // holds the disclosure to that contract.
      "#u-bar", "#u-bar *",
    ],
  },

  /* ── CPL Fact Sheet ──────────────────────────────────────────────────────
     fact-sheet/check_mobile_layout.js asserts ITS statewide grid; this asks
     only what every page must answer. Both, because the first instrument in
     this repo to be pointed at one page found four defects nine jsdom suites
     had missed, and neither instrument subsumes the other. */
  "fact-sheet": {
    file: "fact-sheet/index.html",
    title: "CPL Fact Sheet (public)",
    /* The statewide grid's label strip (Program area, Exhibits, Credit recs,
       Adoptions, Could adopt) is hidden below 561px on purpose: each figure then
       carries its own label through ::before (factsheet.css, the 560px block).
       Measured S350 at 390px: 56 figures, none without its label. */
    mayHideBelow: [".sw-head"],
    /* COBI's blue masthead since 2026-12-31, with a line of the page's own tools. */
    keyboard: async (page) => (await mastheadChecks(page)).concat(await factsheetMenuChecks(page)),
  },
  /* What is CPL? pressed on the Fact Sheet: the window frames a section of the page it stands on. */
  "fact-sheet-what-is-cpl": {
    file: "fact-sheet/index.html",
    title: "CPL Fact Sheet, What is CPL? and the common terms, dark",
    widths: [390, 1280],
    settle: 1200,
    mayHideBelow: [".sw-head"],
    seed: async (page) => {
      await page.waitForSelector("#cplh-panel [data-cpllk]", { state: "attached", timeout: 20000 }); await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      for (const word of ["[data-cplh-links]", '#cplh-panel [data-cpllk="cpl"]']) { await page.focus(word); await page.keyboard.press("Enter"); await page.waitForTimeout(400); }
    },
    keyboard: (page) => cplWindowChecks(page, ["Resource Links", "Resource Links", "Resource Links"]),
  },
  /* Ask Sierra open beside the Fact Sheet (Sam, Open Asks Sheet 126 card 1: the side bar in
     place of the drawer), from her chip: the page's own word left the header on 2026-10-30
     (Sam: one header row), so the target opens her as the funding page's does (S546). */
  "fact-sheet-sierra": {
    file: "fact-sheet/index.html",
    title: "CPL Fact Sheet, Ask Sierra open from her chip",
    widths: [390, 1024, 1440],
    mayHideBelow: [".sw-head"],
    seed: (page) => seedSierraFromChip(page, "light"),
    keyboard: async (page) => publicLibrarySierraChecks(page),
  },
  "fact-sheet-sierra-dark": {
    file: "fact-sheet/index.html",
    title: "CPL Fact Sheet, Ask Sierra open, dark",
    widths: [390, 1440],
    mayHideBelow: [".sw-head"],
    seed: (page) => seedSierraFromChip(page, "dark"),
  },
  /* The same page dark (S352: First Light's port put it on the cpl_theme contract). */
  "fact-sheet-dark": {
    file: "fact-sheet/index.html",
    title: "CPL Fact Sheet (public), dark",
    mayHideBelow: [".sw-head"],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")),
    keyboard: mastheadChecks,
  },

  /* The public CPL Library (2026-10-20). It reads cpl_library_public() live, which a
     test run cannot reach, so the seed paints three listed pieces through the page's
     own render: a card grid, the kind filter and a long title are what we measure. */
  "public-library": {
    file: "library/index.html",
    title: "CPL Library (public)",
    seed: seedPublicLibrary,
    keyboard: mastheadChecks,
  },
  "public-library-dark": {
    file: "library/index.html",
    title: "CPL Library (public), dark",
    seed: (page) => seedPublicLibrary(page, "dark"),
  },
  /* The library with the Ask Sierra side bar open: the chip, Close and the page beside her (S469).
     Her own page inside the frame is swept as "sierra". */
  "public-library-sierra": {
    file: "library/index.html",
    title: "CPL Library (public), Ask Sierra open",
    widths: [320, 390, 768, 1024, 1280, 1440],
    seed: (page) => seedPublicLibrarySierra(page, "light"),
    keyboard: async (page) => publicLibrarySierraChecks(page),
  },
  "public-library-sierra-dark": {
    file: "library/index.html",
    title: "CPL Library (public), Ask Sierra open, dark",
    widths: [390, 1280],
    seed: (page) => seedPublicLibrarySierra(page, "dark"),
  },

  /* The public Library's own pages (S469; Sam, 2026-10-25: "GitHub Pages now"): a piece made
     as a Claude artifact, copied under library/<slug>/ by scripts/library_page.py. */
  /* The masthead of a piece comes from library/piece_header.js: measured where the piece's own header joins it (here, in light, dark and the team's view, and
     on the summit address, whose header starts below the page's margin), and where the page leaves room under it (library-college-collections-plan,
     library-pathways-partners and cpl-opportunity). */
  "library-ell-iet": { file: "library/ell-iet-cpl-starting-points/index.html", title: "ELL IET CPL Starting Points (public Library page)",
    seed: (page) => page.waitForSelector(".cpl-band-mast", { timeout: 20000 }), keyboard: mastheadChecks },
  "library-ell-iet-team": { file: "library/ell-iet-cpl-starting-points/index.html", title: "ELL IET CPL Starting Points, the team's header (public Library page)", widths: [320, 390, 800, 1280],
    seed: async (page) => {
      await page.evaluate(() => localStorage.setItem("cpl_team_pass", "seed")); await page.reload({ waitUntil: "load" });
      await page.waitForSelector(".cpl-band-mast .cplh-back", { timeout: 20000 }); await page.evaluate(() => localStorage.removeItem("cpl_team_pass"));
    },
    keyboard: mastheadChecks },
  /* A piece's Resource Links and its window come from piece_header.js and resource_links.js, in the piece's own colors: read in dark, opened by keyboard. */
  "library-ell-iet-what-is-cpl": { file: "library/ell-iet-cpl-starting-points/index.html", title: "ELL IET CPL Starting Points, What is CPL? open, dark (public Library page)", widths: [390, 1280], settle: 1200,
    seed: async (page) => {
      await page.waitForSelector(".cpl-band-mast .cplh-nav [data-cpllk]", { state: "attached", timeout: 20000 }); await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      for (const word of ["[data-cplh-links]", '#cplh-panel [data-cpllk="cpl"]']) { await page.focus(word); await page.keyboard.press("Enter"); await page.waitForTimeout(400); }
    },
    keyboard: (page) => cplWindowChecks(page, ["Resource Links", "Resource Links", "Resource Links"]) },
  "library-college-collections-plan": { file: "library/college-collections-plan/index.html", title: "College Collections Plan (public Library page)",
    seed: (page) => page.waitForSelector(".cpl-band-mast", { timeout: 20000 }), keyboard: (page) => mastheadChecks(page, { flat: true }) },
  "library-pathways-partners": { file: "library/cpl-pathways-partners-ppm-cvc-assist/index.html", title: "CPL Pathways partners, a sketch for discussion (public Library page)",
    seed: (page) => page.waitForSelector(".cpl-band-mast", { timeout: 20000 }), keyboard: (page) => mastheadChecks(page, { flat: true, noSkip: true }) },
  "library-pathways-tour": { ...TOUR, title: "CPL Pathways tour (public Library page)", widths: [320, 390, 768, 1024, 1280, 1440], seed: seedTour(), keyboard: (page) => mastheadChecks(page, { flat: true }) },
  "library-pathways-tour-dark": { ...TOUR, title: "CPL Pathways tour, dark", widths: [390, 1280], seed: seedTour({ theme: "dark" }) },
  "library-pathways-tour-request": { ...TOUR, title: "CPL Pathways tour, a request that did not go through", routes: [{ hash: "15", name: "request" }], widths: [320, 390, 1024, 1280], seed: seedTour({ ask: true }), keyboard: tourChecks },
  "library-pathways-tour-request-dark": { ...TOUR, title: "CPL Pathways tour, a request that did not go through, dark", routes: [{ hash: "15", name: "request" }], widths: [390, 1280], seed: seedTour({ theme: "dark", ask: true }) },
  "library-pathways-tour-sierra": { ...TOUR, title: "CPL Pathways tour, Ask Sierra open", routes: [{ hash: "15", name: "Ask Sierra" }], widths: [390, 1280, 1440], seed: seedTour({ sierra: true }) },
  /* The Innovation Showcase pages (Dec 8, 2026; scripts/innovation_showcase/build.py). The slideshow is read paused on its
     first story and on its closing slide (?still=1, ?cta=1), so the measurement is of a fixed frame. */
  "library-innovation-showcase": { file: "library/cpl-innovation-showcase/index.html", title: "CPL Innovation Showcase (public Library page)",
    /* The event tag and "Take this page with you" QR are for the laptop screen; a phone already has the page. */
    mayHideBelow: [".sc-head .tag", ".bottom .qr"] },
  "library-my-cpl-story": { file: "library/my-cpl-story/index.html", query: "?still=1", title: "My CPL Story slideshow (public Library page)",
    targetSizeExempt: STORY_STEP_EXEMPT, mayHideBelow: STORY_MOBILE_SWAP },
  "library-my-cpl-story-cta": { file: "library/my-cpl-story/index.html", query: "?cta=1&still=1&t=9", title: "My CPL Story, the closing slide (public Library page)",
    targetSizeExempt: STORY_STEP_EXEMPT, mayHideBelow: STORY_MOBILE_SWAP },
  "library-ell-hp": { file: "library/ell-healthcare-pathways-cpl-starting-points/index.html", title: "ELL Healthcare Pathways CPL Starting Points (public Library page)" },
  "library-ell-hp-dark": { file: "library/ell-healthcare-pathways-cpl-starting-points/index.html", title: "ELL Healthcare Pathways CPL Starting Points, dark", widths: [390, 1280],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")) },
  /* Version 2's draft at its own link (S786, 2026-12-09): the public copy stays until Replace the public copy. */
  "library-ell-hp-v2-draft": { file: "library/ell-healthcare-pathways-cpl-starting-points-v2-draft/index.html", title: "ELL Healthcare Pathways CPL Starting Points, Version 2 draft" },
  "library-ell-hp-v2-draft-dark": { file: "library/ell-healthcare-pathways-cpl-starting-points-v2-draft/index.html", title: "ELL Healthcare Pathways CPL Starting Points, Version 2 draft, dark", widths: [390, 1280],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")) },
  /* Version 3's draft at its own link (S796n, 2026-12-12): Version 2 with the two Library links Sam asked for at the top. */
  "library-ell-hp-v3-draft": { file: "library/ell-healthcare-pathways-cpl-starting-points-v3-draft/index.html", title: "ELL Healthcare Pathways CPL Starting Points, Version 3 draft" },
  "library-ell-hp-v3-draft-dark": { file: "library/ell-healthcare-pathways-cpl-starting-points-v3-draft/index.html", title: "ELL Healthcare Pathways CPL Starting Points, Version 3 draft, dark", widths: [390, 1280],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")) },
  "library-noncredit": { file: "library/noncredit-to-credit-how-noncredit-learning-can-result-in-cre-mw53clp5/index.html", title: "Noncredit to Credit (public Library page)" },
  "library-ell-iet-dark": { file: "library/ell-iet-cpl-starting-points/index.html", title: "ELL IET CPL Starting Points, dark", widths: [390, 1280],
    seed: async (page) => { await page.waitForSelector(".cpl-band-mast", { timeout: 20000 }); await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")); },
    keyboard: mastheadChecks },
  "library-cpl-overview": { file: "library/cpl-initiative-overview/index.html", title: "The CPL Initiative overview (public Library page)" },
  "library-cpl-overview-dark": { file: "library/cpl-initiative-overview/index.html", title: "The CPL Initiative overview, dark", widths: [390, 1280],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")) },
  /* The Adult Ed page from a phone to a desktop (Sam, 2026-12-21, S857; in harmony with CPL Pathways and the Credential Catalog,
     2026-12-31): each view and the notes, each table a stack of cards at 390px with 44px targets, in Light and Dark, and a
     keyboard run over the tablist, an "and N more" list, the region picker's announcement, the side bar, the filters' line and
     the question line. Then its states: a college's panel, a question answered with a credential's list and a school's panel
     open, and the header: COBI's blue masthead, in Light and Dark, and Resource Links with What is CPL?, whose colors are this
     page's own. */
  "library-adult-ed": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points (public Library page)",
    widths: [320, 390, 768, 1024, 1280, 1440], routes: ADULT_ED_VIEWS, seed: (page) => seedAdultEd(page), keyboard: async (page) => (await adultEdTopChecks(page)).concat(await adultEdKeyboardChecks(page)) },
  "library-adult-ed-dark": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points, dark", widths: [390, 1280], routes: ADULT_ED_VIEWS, seed: (page) => seedAdultEd(page, "dark") },
  "library-adult-ed-side": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points, a college's noncredit programs in the side bar",
    widths: [390, 1280], routes: [{ hash: "noncredit", name: "College noncredit, side bar" }],
    seed: (page) => seedAdultEd(page, "light", async () => {
      await page.evaluate(() => { if (location.hash !== "#noncredit") location.hash = "noncredit"; });
      await page.waitForSelector(".nct button[data-ncc]", { timeout: 20000 });
      await page.evaluate(() => { const b = [...document.querySelectorAll(".nct button[data-ncc]")].find((x) => x.dataset.ncc === "Cabrillo") || document.querySelector(".nct button[data-ncc]"); b.click(); });
      await page.waitForSelector("#side:not([hidden])", { timeout: 5000 }); }) },
  "library-adult-ed-asked": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points, a question answered, a credential's list and a school's panel",
    widths: [390, 1280], routes: [{ hash: "adopt", name: "A question answered" }], seed: (page) => seedAdultEd(page, "light", adultEdAsked) },
  "library-adult-ed-asked-dark": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points, a question answered, dark",
    widths: [390, 1280], routes: [{ hash: "adopt", name: "A question answered" }], seed: (page) => seedAdultEd(page, "dark", adultEdAsked) },
  "library-adult-ed-links": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points, Resource Links open",
    widths: [390, 1280], seed: (page) => seedAdultEd(page, "light", () => pressWords(page, ["Resource Links"])),
    keyboard: adultEdMasthead },
  "library-adult-ed-links-dark": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points, Resource Links open, dark",
    widths: [390, 1280], seed: (page) => seedAdultEd(page, "dark", () => pressWords(page, ["Resource Links"])), keyboard: adultEdMasthead },
  "library-adult-ed-what-is-cpl": { file: ADULT_ED, title: "Adult education and noncredit: CPL starting points, What is CPL? open, dark",
    widths: [390, 1280], settle: 1200, seed: (page) => seedAdultEd(page, "dark", async () => {   // by keyboard: the list shuts as the window takes the focus
      for (const word of ["[data-cplh-links]", '#cplh-panel [data-cpllk="cpl"]']) { await page.focus(word); await page.keyboard.press("Enter"); await page.waitForTimeout(400); } }),
    keyboard: (page) => cplWindowChecks(page, ["Resource Links", "Resource Links", "Resource Links"]) },
  "library-dsp": { file: "library/dsp-credit-starting-points/index.html", title: "DSP Credit Starting Points (public Library page)" },
  "library-dsp-dark": { file: "library/dsp-credit-starting-points/index.html", title: "DSP Credit Starting Points, dark", widths: [390, 1280],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")) },
  /* The Chancellor's Summit address (S531; Sam, 2026-10-30: "Can I host it from git or the library itself?"):
     a captioned film and its transcript. */
  "library-chancellor-address": { file: "library/chancellor-summit-address/index.html", title: "Chancellor's Summit address (public Library page)",
    seed: (page) => page.waitForSelector(".cpl-band-mast", { timeout: 20000 }), keyboard: mastheadChecks },
  "library-chancellor-address-dark": { file: "library/chancellor-summit-address/index.html", title: "Chancellor's Summit address, dark", widths: [390, 1280],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")) },

  /* The Knowledge Base portal, as a team member sees it (S423): the sign-in view, the reader
     with a synthetic document, and the composer. Light only: the portal carries First Light's
     light tokens and no dark palette yet. */
  "kb-portal": {
    file: "kb-portal/index.html",
    title: "Knowledge Base portal: sign-in",
    seed: (page) => seedKbPortal(page, "login"),
  },
  "kb-portal-reader": {
    file: "kb-portal/index.html",
    title: "Knowledge Base portal: reading a document (synthetic)",
    seed: (page) => seedKbPortal(page, "reader"),
  },
  "kb-portal-composer": {
    file: "kb-portal/index.html",
    title: "Knowledge Base portal: the new-document composer (synthetic)",
    seed: (page) => seedKbPortal(page, "composer"),
  },

  /* The privacy page Google's consent screen links for the Library filer
     (scripts/library_file.py); public, one column of prose (2026-10-06). */
  privacy: {
    file: "privacy.html",
    title: "Privacy: the CPL Library filer (public)",
    mayHideBelow: [],
  },
  /* The same page dark (S351, its first UI pass put it on the cpl_theme contract). */
  "privacy-dark": {
    file: "privacy.html",
    title: "Privacy: the CPL Library filer, dark",
    mayHideBelow: [],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")),
  },

  /* ── The public funding explainer ────────────────────────────────────────
     funding-model/index.html hosts the Implementation Funding tab's own
     college section in embed mode and paints the rest from the engine. It is
     a shipped PUBLIC view — cpl_funding_public.html has redirected here since
     2026-09-09 and the URL went to colleges — and until 2026-09-12 no a11y
     target covered it: the tab it embeds is measured under `cobi`, the page
     around it by nothing. Distinct from scripts/check_public_page_layout.js
     (the lane's NEXT ⑥), which asserts one page's grid; this asks what every
     page must answer. Nothing may vanish at a narrow width: its breakpoints
     only re-stack grids.

     Measured when added (9 widths): 245 targets under 24x24 at every width
     — the embedded college section's per-college Confirm Participation links
     (cplfund-optin-jump), the detail carets (cplfund-caret, 19-22px tall), the
     Download-as-Excel button (cplfund-optbtn) and eight inputs — and, at
     430px and below, two scrolling .tablebox regions not keyboard reachable.
     All of it is cpl_funding.js's shared section, so the /a11y-pass on the
     funding tab fixes both surfaces at once. A target that fails is still the
     right target: this file measures, it does not certify. */
  "funding-model": {
    file: "funding-model/index.html",
    title: "Funding model explainer (public)",
    mayHideBelow: [],
    /* COBI's blue masthead since 2026-12-31: the name, Resource Links, PDF and Collapse all. */
    keyboard: async (page) => mastheadChecks(page, { least: 4 }),
  },
  /* With its Simple view switch, as every reader meets the page (simpleViewLive, on since 2026-11-25). The setting comes
     from the live store, which no target reads, so it is set here. */
  "funding-model-simple": {
    file: "funding-model/index.html",
    title: "Funding model explainer with its Simple view switch, on",
    widths: [320, 390, 768, 1024, 1280, 1440],
    mayHideBelow: [],
    seed: (page) => seedSimpleView(page),
    keyboard: async (page) => (await mastheadChecks(page)).concat(await simpleSwitchChecks(page)),
  },
  /* What is CPL? pressed in this page's own list. */
  "funding-model-what-is-cpl": {
    file: "funding-model/index.html",
    title: "Funding model explainer, What is CPL? and the common terms",
    widths: [390, 1280],
    settle: 1200,
    mayHideBelow: [],
    seed: async (page) => {
      await seedSimpleView(page); await page.waitForSelector("#cplh-panel [data-cpllk]", { state: "attached", timeout: 20000 });
      for (const word of ["[data-cplh-links]", '#cplh-panel [data-cpllk="cpl"]']) { await page.focus(word); await page.keyboard.press("Enter"); await page.waitForTimeout(400); }
    },
    keyboard: (page) => cplWindowChecks(page, ["Resource Links", "Resource Links", "Resource Links"]),
  },
  "funding-model-sierra": {
    file: "funding-model/index.html",
    title: "Funding model explainer, Ask Sierra open from her chip",
    widths: [320, 390, 1024, 1440],
    mayHideBelow: [],
    seed: (page) => seedSierraFromChip(page, "light"),
    keyboard: async (page) => publicLibrarySierraChecks(page),
  },

  /* The guidance memo (Sam, 2026-10-21), linked from the explainer's Contents. */
  "funding-memo": {
    file: "funding-model/memo/index.html",
    title: "Funding guidance memo (public)",
    mayHideBelow: [],
  },
  /* The funding introduction film (2026-10-26), the published cut the explainer
     links as its introduction video: the player filling the window, the
     Transcript fold and the scene list below it. Built from
     prototype/funding_video/funding_in_motion.src.html by build.py. */
  "funding-film": {
    file: "prototype/funding_video/funding_in_motion_s2.html",
    title: "Funding introduction film (public)",
    mayHideBelow: [],
  },
  /* Its narrated cut (2026-10-27), Sierra's voice over the same picture, linked
     right after it in the explainer's Contents as the alternative for a listener
     who cannot see the picture (WCAG 1.2.5; Sheet 136 card 1). Built by
     build.py n2; the captions fold over the stage. */
  "funding-film-narrated": {
    file: "prototype/funding_video/funding_in_motion_n2.html",
    title: "Funding introduction film, narrated (public)",
    mayHideBelow: [],
  },

  /* ── The public adoption page (Sam, Open Asks Sheet 147, 2026-10-31) ──
     library/adopt/, settled credentials in Malone's CPL/AI look. Measured on one college (the
     cards, the Already teaches pill, the Request Quick Adopt chips) and on the College matrix
     narrowed to a region (the vertical headers, the shaded cells, the windowed rows). */
  "public-adopt": {
    file: "library/adopt/index.html",
    query: "?college=Norco%20College",
    title: "Credential Catalog (public)",
    seed: (page) => page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 }),
    keyboard: mastheadChecks,
  },
  "public-adopt-dark": {
    file: "library/adopt/index.html",
    query: "?college=Norco%20College",
    title: "Credential Catalog (public), dark",
    widths: [390, 1280],
    seed: async (page) => {
      await page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 });
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
    },
    keyboard: mastheadChecks,
  },
  // The Catalog as the team sees it: library/piece_header.js puts Back to Team Library first at the right, so the masthead's words take more lines. The phrase
  // that says so is taken back out of the browser once the link stands.
  "public-adopt-team": {
    file: "library/adopt/index.html",
    query: "?college=Norco%20College",
    title: "Credential Catalog, the team's header (public)",
    seed: async (page) => {
      await page.evaluate(() => localStorage.setItem("cpl_team_pass", "seed")); await page.reload({ waitUntil: "load" });
      await page.waitForSelector(".cpl-band-mast .cplh-back", { timeout: 20000 }); await page.evaluate(() => localStorage.removeItem("cpl_team_pass"));
      await page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 });
    },
    keyboard: mastheadChecks,
  },
  // What is CPL? on the Catalog, in dark, where the window's ground comes from the page's own --surface. The header's list shuts
  // when the window takes the focus, so every way out lands on the word that opens the list.
  "public-adopt-what-is-cpl": {
    file: "library/adopt/index.html",
    title: "Credential Catalog (public), What is CPL? and the common terms, dark",
    widths: [390, 1280],
    settle: 1200,
    seed: async (page) => {
      await page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 });
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      for (const word of ["[data-cplh-links]", '#cplh-panel [data-cpllk="cpl"]']) { await page.focus(word); await page.keyboard.press("Enter"); await page.waitForTimeout(400); }
    },
    keyboard: (page) => cplWindowChecks(page, ["Resource Links", "Resource Links", "Resource Links"]),
  },
  "public-adopt-matrix": {
    file: "library/adopt/index.html",
    title: "Credential Catalog (public), College matrix with a cell's panel open",
    seed: async (page) => {
      await page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 });
      await page.evaluate(() => { document.querySelector('[data-view="matrix"]').click(); });
      await page.waitForSelector("#ad-mx-body td.art button", { timeout: 20000 });
      await page.evaluate(() => { document.querySelector("#ad-mx-body td.art button").click(); });
      await page.waitForSelector("#ad-panel.open", { timeout: 20000 });
    },
  },
  "public-adopt-list": {
    file: "library/adopt/index.html",
    title: "Credential Catalog (public), the List with every CPL status",
    widths: [390, 1280],
    seed: async (page) => {
      await page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 });
      await page.waitForFunction(() => !document.getElementById("kpi-harvested").hidden, null, { timeout: 20000 });
      await page.evaluate(() => { document.getElementById("kpi-harvested").click(); });
      await page.waitForSelector("#ad-tbl-body .req-w", { timeout: 20000 });
    },
  },

  /* ── Worth a faculty review (Sam, 2026-12-31) ── the list, a course's outcomes beside the issuer's words, one checked,
     and MAP's exhibit form filled from it. */
  "public-adopt-review": {
    file: "library/adopt/index.html",
    query: "?college=Fresno%20City%20College",
    title: "Credential Catalog (public), a faculty review open from the list",
    widths: [390, 1280],
    seed: async (page) => {
      await page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 });
      await page.evaluate(() => document.querySelector('[data-rvv="list"]').click());   // a pointer press would hide every focus ring
      await page.waitForSelector("#ad-review .conf", { timeout: 20000 });
      await page.evaluate(() => document.querySelector("#ad-review [data-review]").click());
      await page.waitForSelector("#rv-match [data-rv-met]", { timeout: 20000 });
      await page.evaluate(() => document.querySelector("#rv-match [data-rv-met]").click());
      await page.waitForSelector("#rv-exhibit .exd-t", { timeout: 20000 });
    },
  },
  "public-adopt-review-dark": {
    file: "library/adopt/index.html",
    query: "?college=Fresno%20City%20College",
    title: "Credential Catalog (public), a faculty review, dark",
    widths: [390, 1280],
    seed: async (page) => {
      await page.waitForFunction(() => !/Loading/.test(document.getElementById("ad-state").textContent), null, { timeout: 20000 });
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      await page.evaluate(() => document.querySelector('[data-rvv="list"]').click());   // a pointer press would hide every focus ring
      await page.waitForSelector("#ad-review .conf", { timeout: 20000 });
      await page.evaluate(() => document.querySelector("#ad-review [data-review]").click());
      await page.waitForSelector("#rv-match [data-rv-met]", { timeout: 20000 });
      await page.evaluate(() => document.querySelector("#rv-match [data-rv-met]").click());
      await page.waitForSelector("#rv-exhibit .exd-t", { timeout: 20000 });
    },
  },

  /* ── A request's evidence (Sam, 2026-12-28) ── library/adopt/evidence/, the page a college opens from a request, and the
     same page small in the Catalog's request form. Measured on the rated example, with every quote's shaded words and the
     bars; on one CPL-AI has not compared; and on the form. */
  "public-adopt-evidence": {
    file: "library/adopt/evidence/index.html",
    query: "?credential=CompTIA%20PenTest%2B&issuer=CompTIA&college=Allan%20Hancock%20College&course=AJ%20162",
    title: "A request's evidence (public)",
    seed: (page) => page.waitForSelector("#ev-rows-h", { timeout: 20000 }),
    keyboard: mastheadChecks,
  },
  // credit MAP holds at this college already: said first, with no letter, draft or decision after it. The Catalog's nightly file
  // decides which of the two forms this address shows, so the target asks for either.
  "public-adopt-evidence-held": {
    file: "library/adopt/evidence/index.html",
    query: "?credential=ASE%20A1%3A%20Engine%20Repair&college=Bakersfield%20College&course=AUTO%20B20",
    title: "A request's evidence (public), the credit in MAP already",
    widths: [390, 1280],
    seed: (page) => page.waitForSelector("#ev-who", { timeout: 20000 }),
  },
  // a pair the model scored: a number on every row and no written reason beside it
  "public-adopt-evidence-scored": {
    file: "library/adopt/evidence/index.html",
    query: "?credential=ServSafe%20Food%20Protection%20Manager%20Certification&college=Riverside%20City%20College&course=CUL%2050",
    title: "A request's evidence (public), scored by the model",
    widths: [390, 1280],
    seed: (page) => page.waitForSelector(".ev-meter", { timeout: 20000 }),
  },
  "public-adopt-evidence-letter": {
    file: "library/adopt/evidence/index.html",
    query: "?credential=CompTIA%20PenTest%2B&issuer=CompTIA&college=Allan%20Hancock%20College&course=AJ%20162",
    title: "A request's evidence (public), its letter open",
    widths: [390, 1280],
    seed: async (page) => {
      await page.waitForSelector("#ev-letter:not([hidden])", { timeout: 20000 });
      await page.evaluate(() => document.getElementById("ev-letter").click());   // a pointer press would hide every focus ring
      await page.waitForSelector("#ev-letter-box textarea", { timeout: 20000 });
    },
  },
  "public-adopt-evidence-letter-dark": {
    file: "library/adopt/evidence/index.html",
    query: "?credential=CompTIA%20PenTest%2B&issuer=CompTIA&college=Allan%20Hancock%20College&course=AJ%20162",
    title: "A request's evidence (public), its letter open, dark",
    widths: [390, 1280],
    seed: async (page) => {
      await page.waitForSelector("#ev-letter:not([hidden])", { timeout: 20000 });
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      await page.evaluate(() => document.getElementById("ev-letter").click());   // a pointer press would hide every focus ring
      await page.waitForSelector("#ev-letter-box textarea", { timeout: 20000 });
    },
  },
  "public-adopt-evidence-dark": {
    file: "library/adopt/evidence/index.html",
    query: "?credential=CompTIA%20PenTest%2B&issuer=CompTIA&college=Allan%20Hancock%20College&course=AJ%20162",
    title: "A request's evidence (public), dark",
    widths: [390, 1280],
    seed: async (page) => {
      await page.waitForSelector("#ev-rows-h", { timeout: 20000 });
      await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
    },
  },
  "public-adopt-evidence-none": {
    file: "library/adopt/evidence/index.html",
    query: "?credential=Certified%20Ethical%20Hacker%20(CEH)&issuer=EC-Council&college=Allan%20Hancock%20College&course=AJ%20162",
    title: "A request's evidence (public), a certification CPL-AI has not compared",
    widths: [390, 1280],
    seed: (page) => page.waitForSelector(".ev-beside", { timeout: 20000 }),
  },
  "public-adopt-request": {
    file: "library/adopt/index.html",
    query: "?credential=CompTIA%20SecurityX&issuer=CompTIA&college=Allan%20Hancock%20College&course=AJ%20162",
    title: "Credential Catalog (public), a request with what the college will see",
    widths: [390, 1280],
    seed: (page) => page.waitForSelector("#pn-see .ev-mini", { timeout: 20000 }),
  },

  /* ── The CPL opportunity visual (Ashley and Sam, 2026-10-20) ──
     library/cpl-opportunity/index.html (moved from cpl-opportunity/, which forwards,
     Sheet 131 card 2, 2026-10-26), one college per ?college=, linked from My
     College and the CPL Pathways college picker ("Create My College CPL Plan"). Measured
     here with no college chosen: the picker, the status line and the empty
     state, which is what the page paints before its ~45 MB of data arrive. */
  "cpl-opportunity": {
    file: "library/cpl-opportunity/index.html",
    title: "CPL opportunity visual (shareable)",
    mayHideBelow: [],
    seed: (page) => page.waitForSelector(".cpl-band-mast", { timeout: 20000 }),
    keyboard: (page) => mastheadChecks(page, { flat: true }),
  },
  "cpl-opportunity-dark": {
    file: "library/cpl-opportunity/index.html",
    title: "CPL opportunity visual (shareable), dark",
    mayHideBelow: [],
    seed: (page) => page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")),
  },

  /* ── The funding tab's Public page view (S307, 2026-09-30; reshaped 2026-10-15) ──
     Sam asked for the Public view and the explainer to be audited for
     consistent margins, AA and phone widths. Since 2026-10-15 (his call 1 on
     the one public funding page) the Public page view frames funding-model/
     itself, so this target measures the tab's chrome around the frame, opened
     by its link (?fundview=public); the page inside it is the page the two
     funding-model targets measure, and this runner does not read into frames.
     The old funding-public-mycpl target drew My CPL Funding on the tab's own
     public rendering, which retired with it; funding-model-mycpl holds that
     view on the one page that draws it. */
  "funding-public": {
    file: "index.html",
    query: "?fundview=public",
    title: "Implementation Funding, Public page view",
    routes: [{ hash: "implementation-funding", name: "public-view" }],
    widths: [390, 768, 1024, 1440],
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* How to meet it (Sam, 2026-10-15, call 5): the confirmation condition's
     dialog open over the statewide Eligibility requirements, the one dialog
     every surface opens. */
  "funding-model-howto": {
    file: "funding-model/index.html",
    title: "Funding model explainer: a How to meet it dialog open",
    widths: [390, 1440],
    seed: async (page) => {
      await page.evaluate(() => {
        const b = document.querySelector('#req-list [data-howto="part"]');
        if (b) b.click();
        // showModal() makes the page behind the dialog inert without the
        // attribute, which is what the focus measurement reads; say so, as
        // the Sierra dock does (S349), so the page behind is not measured here.
        const dlg = document.getElementById("cplFundHowTo");
        Array.prototype.forEach.call(document.body.children, (el) => { if (el !== dlg) el.setAttribute("inert", ""); });
      });
      await page.waitForTimeout(300);
    },
    mayHideBelow: [],
  },
  /* The participation form, email first (Sam, 2026-10-28): one row's form on its
     address and Continue, a second row's past the check with the acknowledgement,
     the name, the title and the support address. Forms paint only on a click, so
     no other target measures them. The domain check reads no remote here and
     passes, as a failed read does on the page. */
  "funding-model-forms": {
    file: "funding-model/index.html",
    title: "Funding model explainer: the confirmation form, on the address and past it",
    widths: [390, 768, 1440],
    seed: async (page) => {
      await page.evaluate(async () => {
        const jumps = () => Array.from(document.querySelectorAll("[data-optinjump]"));
        const wrapOf = (c) => Array.from(document.querySelectorAll("[data-optinwrap]")).find((w) => w.getAttribute("data-optinwrap") === c);
        const first = jumps()[0], second = jumps()[1];
        const a = first && first.getAttribute("data-optinjump"), b = second && second.getAttribute("data-optinjump");
        if (second) second.click();
        const w = b && wrapOf(b);
        if (w) {
          w.querySelector('[data-optinfield="email"]').value = "dean@college.edu";
          w.querySelector("[data-optinemailgo]").click();
          await new Promise((r) => setTimeout(r, 400));
        }
        const f = jumps().find((x) => x.getAttribute("data-optinjump") === a);
        if (f) f.click();
      });
      await page.waitForTimeout(400);
    },
    mayHideBelow: [],
  },
  /* My Institution is hidden on the public page and its code kept (Sam, 2026-10-27);
     this target turns the switch on (cpl_funding.js oneViewOn) so the kept view stays
     measured for the day it returns. */
  "funding-model-mycpl": {
    file: "funding-model/index.html",
    title: "Funding model explainer: My CPL Funding for a district (hidden view, switch on)",
    widths: [390, 768, 1024, 1440],
    seed: async (page) => {
      await page.evaluate(() => {
        window.CPL_FUNDING_ONE_VIEW = true;
        if (window.CPL_FUNDING_TAB) window.CPL_FUNDING_TAB.render();
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        // Step 1 is the one way in since 2026-10-15 (Sam's call 8).
        const pick = document.getElementById("cplFundOnePick");
        const opts = pick ? Array.from(pick.querySelectorAll('optgroup[label="Districts"] option')) : [];
        if (opts.length) { pick.value = opts[0].value; pick.dispatchEvent(new Event("change", { bubbles: true })); }
      });
      await page.waitForTimeout(900);
    },
    mayHideBelow: [],
  },
  /* ── Contracts, signed in (S364 UI pass) ─────────────────────────────────
     The register is gated; the cobi sweep measures its gate. */
  "raci-editor": {
    file: "index.html",
    title: "Team & RACI in edit mode, the matrix's cells as buttons",
    routes: [{ hash: "raci", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedRaciEditor(page, "light", "matrix"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "raci-editor-dark": {
    file: "index.html",
    title: "Team & RACI in edit mode, the matrix's cells as buttons, dark",
    routes: [{ hash: "raci", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedRaciEditor(page, "dark", "matrix"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "raci-directory": {
    file: "index.html",
    title: "Team & RACI in edit mode, the Team Directory's cells as buttons",
    routes: [{ hash: "raci", name: "directory" }],
    widths: [390, 1440],
    seed: (page) => seedRaciEditor(page, "light", "directory"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "raci-directory-dark": {
    file: "index.html",
    title: "Team & RACI in edit mode, the Team Directory's cells as buttons, dark",
    routes: [{ hash: "raci", name: "directory" }],
    widths: [390, 1440],
    seed: (page) => seedRaciEditor(page, "dark", "directory"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "nc-partners-editor": {
    file: "index.html",
    title: "Noncredit & Learning Partners with the team phrase: notes, artifacts, Revise",
    routes: [{ hash: "nc-learning-partners", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedNcPartnersEditor(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "nc-partners-editor-dark": {
    file: "index.html",
    title: "Noncredit & Learning Partners with the team phrase: notes, artifacts, Revise, dark",
    routes: [{ hash: "nc-learning-partners", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedNcPartnersEditor(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "library-cards": {
    file: "index.html",
    title: "Library with the team phrase: a ready draft, a session's request, a project, a revise box open",
    routes: [{ hash: "library/cards", name: "cards" }],
    widths: [390, 1440],
    seed: (page) => seedLibrary(page, "light", "cards"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "library-cards-dark": {
    file: "index.html",
    title: "Library with the team phrase: a ready draft, a session's request, a project, a revise box open, dark",
    routes: [{ hash: "library/cards", name: "cards" }],
    widths: [390, 1440],
    seed: (page) => seedLibrary(page, "dark", "cards"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "library-list": {
    file: "index.html",
    title: "Library List with the team phrase: every piece a row, a piece open in the bottom bar",
    routes: [{ hash: "library", name: "list" }],
    widths: [390, 1440],
    seed: (page) => seedLibrary(page, "light", "list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "library-list-dark": {
    file: "index.html",
    title: "Library List with the team phrase: every piece a row, a piece open in the bottom bar, dark",
    routes: [{ hash: "library", name: "list" }],
    widths: [390, 1440],
    seed: (page) => seedLibrary(page, "dark", "list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-stories": {
    file: "index.html",
    title: "My CPL Stories with the team phrase: the List, a story open in the editing sidebar",
    routes: [{ hash: "cpl-stories", name: "list" }],
    widths: [390, 1440],
    seed: (page) => seedCplStories(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-stories-dark": {
    file: "index.html",
    title: "My CPL Stories with the team phrase: the List, a story open in the editing sidebar, dark",
    routes: [{ hash: "cpl-stories", name: "list" }],
    widths: [390, 1440],
    seed: (page) => seedCplStories(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "letters-register": {
    file: "index.html",
    title: "Letters, Memos & Reports with the team phrase: the register, a record open, its recipients",
    routes: [{ hash: "letters", name: "register" }],
    widths: [390, 1440],
    seed: (page) => seedCommsRegister(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "letters-register-dark": {
    file: "index.html",
    title: "Letters, Memos & Reports with the team phrase: the register, a record open, its recipients, dark",
    routes: [{ hash: "letters", name: "register" }],
    widths: [390, 1440],
    seed: (page) => seedCommsRegister(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "governance-editor": {
    file: "index.html",
    title: "Governance with the team phrase: the register, live figures, owners, Docs & doctrine",
    routes: [{ hash: "governance", name: "editor" }],
    widths: [320, 390, 1440],
    seed: (page) => seedGovernance(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "governance-editor-dark": {
    file: "index.html",
    title: "Governance with the team phrase: the register, live figures, owners, Docs & doctrine, dark",
    routes: [{ hash: "governance", name: "editor" }],
    widths: [320, 390, 1440],
    seed: (page) => seedGovernance(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "team-phrases-reviewer": {
    file: "index.html",
    title: "Team Phrases signed in as a reviewer: the four phrases, one revealed, a saved and a failed message",
    routes: [{ hash: "team-phrases", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedTeamPhrases(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "team-phrases-reviewer-dark": {
    file: "index.html",
    title: "Team Phrases signed in as a reviewer, dark",
    routes: [{ hash: "team-phrases", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedTeamPhrases(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Admin, signed in as a reviewer (S368) ─────────────────────────────
     The arrange list, the inventory, the gate badges, Blast Radius and the
     live-session control paint only for a reviewer; the cobi sweep is signed out. */
  /* ── First Light, signed in as a reviewer (S642, #3153) ──────────────── */
  "first-light-greeting": {
    file: "index.html",
    title: "First Light's greeting, as the day's first visit meets it",
    routes: [{ hash: "dashboard", name: "greeting" }],
    widths: [390, 1440],
    seed: (page) => page.waitForSelector(".cplfl-overlay.open", { timeout: 20000 }),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "first-light-greeting-dark": {
    file: "index.html",
    title: "First Light's greeting, as the day's first visit meets it, dark",
    routes: [{ hash: "dashboard", name: "greeting" }],
    widths: [390, 1440],
    seed: async (page) => {
      await page.evaluate(() => window.CPL_THEME && window.CPL_THEME.set("dark"));
      await page.waitForSelector(".cplfl-overlay.open", { timeout: 20000 });
    },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "first-light-paintings": {
    file: "index.html",
    title: "First Light signed in as a reviewer: the daily paintings",
    routes: [{ hash: "first-light/paintings", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedFirstLight(page, "light", "paintings"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "first-light-paintings-dark": {
    file: "index.html",
    title: "First Light signed in as a reviewer: the daily paintings, dark",
    routes: [{ hash: "first-light/paintings", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedFirstLight(page, "dark", "paintings"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "first-light-photos": {
    file: "index.html",
    title: "First Light signed in as a reviewer: the photos that cycle on COBI's views",
    routes: [{ hash: "first-light/photos", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedFirstLight(page, "light", "photos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "first-light-photos-dark": {
    file: "index.html",
    title: "First Light signed in as a reviewer: the photos that cycle on COBI's views, dark",
    routes: [{ hash: "first-light/photos", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedFirstLight(page, "dark", "photos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "first-light-sierra-dark": {
    file: "index.html",
    title: "First Light signed in as a reviewer: Sierra's set, dark",
    routes: [{ hash: "first-light/sierra", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedFirstLight(page, "dark", "sierra"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "first-light-sierra": {
    file: "index.html",
    title: "First Light signed in as a reviewer: Sierra's set",
    routes: [{ hash: "first-light/sierra", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedFirstLight(page, "light", "sierra"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "admin-reviewer": {
    file: "index.html",
    title: "Admin signed in as a reviewer, one item open for rename and sites",
    routes: [{ hash: "admin", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedAdmin(page, "light", "tab"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "admin-reviewer-dark": {
    file: "index.html",
    title: "Admin signed in as a reviewer, one item open for who sees it, dark",
    routes: [{ hash: "admin", name: "reviewer" }],
    widths: [320, 390, 1440],
    seed: (page) => seedAdmin(page, "dark", "vis"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── MAP Team Queue, unlocked with the team phrase (S368) ──────────────
     The items, their ages and badges paint only for a phrase holder; the cobi
     sweep is signed out. */
  "map-queue-team": {
    file: "index.html",
    title: "MAP Team Queue unlocked with the team phrase, cleared items shown",
    routes: [{ hash: "map-queue", name: "team" }],
    widths: [320, 390, 1440],
    seed: (page) => seedMapQueue(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "map-queue-team-dark": {
    file: "index.html",
    title: "MAP Team Queue unlocked with the team phrase, cleared items shown, dark",
    routes: [{ hash: "map-queue", name: "team" }],
    widths: [320, 390, 1440],
    seed: (page) => seedMapQueue(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── GR Priorities, unlocked with a GR phrase (S394) ───────────────────
     The register, its filters, memos and artifacts paint only for a phrase
     holder; the cobi sweep is signed out. */
  "gr-priorities-gr": {
    file: "index.html",
    title: "GR Priorities unlocked with a GR phrase, the synthetic register",
    routes: [{ hash: "gr-priorities", name: "gr" }],
    widths: [320, 390, 1440],
    seed: (page) => seedGrPriorities(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "gr-priorities-gr-dark": {
    file: "index.html",
    title: "GR Priorities unlocked with a GR phrase, the synthetic register, dark",
    routes: [{ hash: "gr-priorities", name: "gr" }],
    widths: [320, 390, 1440],
    seed: (page) => seedGrPriorities(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── MAP Data Quality, unlocked with a team phrase (S404) ── */
  "mdq-list": {
    file: "index.html",
    title: "MAP Data Quality, a team-phrase holder's view: the register's cards and filters (synthetic rows)",
    routes: [{ hash: "map-data-quality", name: "list" }],
    widths: [390, 1440],
    seed: (page) => seedMapDataQuality(page, "light", "list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "mdq-list-dark": {
    file: "index.html",
    title: "MAP Data Quality, a team-phrase holder's view: the register's cards and filters, dark (synthetic rows)",
    routes: [{ hash: "map-data-quality", name: "list" }],
    widths: [390, 1440],
    seed: (page) => seedMapDataQuality(page, "dark", "list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "mdq-form": {
    file: "index.html",
    title: "MAP Data Quality, a team-phrase holder's view: the Add form open (synthetic rows)",
    routes: [{ hash: "map-data-quality", name: "form" }],
    widths: [390, 1440],
    seed: (page) => seedMapDataQuality(page, "light", "form"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "mdq-form-dark": {
    file: "index.html",
    title: "MAP Data Quality, a team-phrase holder's view: the Add form open, dark (synthetic rows)",
    routes: [{ hash: "map-data-quality", name: "form" }],
    widths: [390, 1440],
    seed: (page) => seedMapDataQuality(page, "dark", "form"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Sierra Training, signed in as a reviewer (S422) ── */
  "sierra-training-queue": {
    file: "index.html",
    title: "Sierra Training, a reviewer's view: the counts and the feedback queue (synthetic rows)",
    routes: [{ hash: "sierra-training", name: "queue" }],
    widths: [390, 1440],
    seed: (page) => seedSierraTraining(page, "light", "queue"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "sierra-training-queue-dark": {
    file: "index.html",
    title: "Sierra Training, a reviewer's view: the counts and the feedback queue, dark (synthetic rows)",
    routes: [{ hash: "sierra-training", name: "queue" }],
    widths: [390, 1440],
    seed: (page) => seedSierraTraining(page, "dark", "queue"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "sierra-training-guidance": {
    file: "index.html",
    title: "Sierra Training, a reviewer's view: the instructions editor (synthetic rows)",
    routes: [{ hash: "sierra-training", name: "guidance" }],
    widths: [390, 1440],
    seed: (page) => seedSierraTraining(page, "light", "guidance"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "sierra-training-guidance-dark": {
    file: "index.html",
    title: "Sierra Training, a reviewer's view: the instructions editor, dark (synthetic rows)",
    routes: [{ hash: "sierra-training", name: "guidance" }],
    widths: [390, 1440],
    seed: (page) => seedSierraTraining(page, "dark", "guidance"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Memory, unlocked with a team phrase (S398) ── */
  "memory-add": {
    file: "index.html",
    title: "Memory, a team-phrase holder's view: the Add form open (synthetic rows)",
    routes: [{ hash: "memory", name: "add" }],
    widths: [390, 1440],
    seed: (page) => seedMemory(page, "light", "add"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "memory-add-dark": {
    file: "index.html",
    title: "Memory, a team-phrase holder's view: the Add form open, dark (synthetic rows)",
    routes: [{ hash: "memory", name: "add" }],
    widths: [390, 1440],
    seed: (page) => seedMemory(page, "dark", "add"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "memory-entry": {
    file: "index.html",
    title: "Memory, a team-phrase holder's view: a record's tools (synthetic rows)",
    routes: [{ hash: "memory", name: "entry" }],
    widths: [390, 1440],
    seed: (page) => seedMemory(page, "light", "entry"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "memory-entry-dark": {
    file: "index.html",
    title: "Memory, a team-phrase holder's view: a record's tools, dark (synthetic rows)",
    routes: [{ hash: "memory", name: "entry" }],
    widths: [390, 1440],
    seed: (page) => seedMemory(page, "dark", "entry"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "memory-report": {
    file: "index.html",
    title: "Memory, a team-phrase holder's view: the Report view (synthetic rows)",
    routes: [{ hash: "memory", name: "report" }],
    widths: [390, 1440],
    seed: (page) => seedMemory(page, "light", "report"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "memory-report-dark": {
    file: "index.html",
    title: "Memory, a team-phrase holder's view: the Report view, dark (synthetic rows)",
    routes: [{ hash: "memory", name: "report" }],
    widths: [390, 1440],
    seed: (page) => seedMemory(page, "dark", "report"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "contracts": {
    file: "index.html",
    title: "Contracts, a reviewer's view of the V0718 fixture",
    routes: [{ hash: "contracts", name: "reviewer" }],
    widths: [390, 1440],
    seed: (page) => seedContracts(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "contracts-dark": {
    file: "index.html",
    title: "Contracts, a reviewer's view of the V0718 fixture, dark",
    routes: [{ hash: "contracts", name: "reviewer" }],
    widths: [390, 1440],
    seed: (page) => seedContracts(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Annual Workplan Goals, signed in (S364) ─────────────────────────────
     The editor's words, its save states and the Add new row dialog paint only
     for a signed-in editor; the cobi sweep is signed out. */
  "workplan-goals-editor": {
    file: "index.html",
    title: "Annual Workplan Goals, signed in, one cell in each save state",
    routes: [{ hash: "workplan-goals", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedWorkplanGoalsEditor(page, "light", false),
    keyboard: async (page) => workplanGoalsKeyboardChecks(page),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "workplan-goals-editor-dark": {
    file: "index.html",
    title: "Annual Workplan Goals, signed in, one cell in each save state, dark",
    routes: [{ hash: "workplan-goals", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedWorkplanGoalsEditor(page, "dark", false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "workplan-goals-add": {
    file: "index.html",
    title: "Annual Workplan Goals, the Add sub-activity dialog",
    routes: [{ hash: "workplan-goals", name: "add" }],
    widths: [390, 1440],
    seed: (page) => seedWorkplanGoalsEditor(page, "light", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "workplan-goals-add-dark": {
    file: "index.html",
    title: "Annual Workplan Goals, the Add sub-activity dialog, dark",
    routes: [{ hash: "workplan-goals", name: "add" }],
    widths: [390, 1440],
    seed: (page) => seedWorkplanGoalsEditor(page, "dark", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Budget, signed in, mid-save (S364) ──────────────────────────────────
     The save states paint only while a write is in flight; the cobi sweep is
     signed out and never sees them. */
  "budget-editor": {
    file: "index.html",
    title: "Budget, signed in, one cell in each save state",
    routes: [{ hash: "budget", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedBudgetEditor(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "budget-editor-dark": {
    file: "index.html",
    title: "Budget, signed in, one cell in each save state, dark",
    routes: [{ hash: "budget", name: "editor" }],
    widths: [390, 1440],
    seed: (page) => seedBudgetEditor(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The funding tab, signed in (S364 UI pass) ───────────────────────────
     The cobi sweep is signed out, so it never paints the curator's controls,
     the ones the 2026-10-09 rule turned into underlined words. */
  "funding-curator": {
    file: "index.html",
    title: "Implementation Funding, signed in as a curator",
    routes: [{ hash: "implementation-funding", name: "curator" }],
    widths: [390, 1440],
    seed: (page) => seedFundingCurator(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* The noncredit outcomes lane (Scenario 4, 2026-10-22): no committed config
     paints it yet, so this target seeds it (seedFundingNcOutcomes). */
  "funding-curator-nc": {
    file: "index.html",
    title: "Implementation Funding, signed in, the noncredit outcomes lane",
    routes: [{ hash: "implementation-funding", name: "curator-nc" }],
    widths: [390, 1440],
    seed: (page) => seedFundingNcOutcomes(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "funding-curator-nc-dark": {
    file: "index.html",
    title: "Implementation Funding, signed in, the noncredit outcomes lane, dark",
    routes: [{ hash: "implementation-funding", name: "curator-nc" }],
    widths: [390, 1440],
    seed: (page) => seedFundingNcOutcomes(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "funding-curator-dark": {
    file: "index.html",
    title: "Implementation Funding, signed in as a curator, dark",
    routes: [{ hash: "implementation-funding", name: "curator" }],
    widths: [390, 1440],
    seed: (page) => seedFundingCurator(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── My College: Reported expenditures (S308, 2026-09-30) ─────────────────
     The Reporting box's college half. A contact MAP lists for a college reads
     its reports, read only; everyone else gets the sign-in. The cobi target
     opens My College on its scope question, so neither state is on screen
     there. These two targets seed each state the way cpl_funding_my_reports()
     would fill it (the sweep has no session to ask with); the sweep seeds once
     per width, so each state is its own target. */
  "my-college-reports": {
    file: "index.html",
    title: "My College: Reported expenditures, a contact's table",
    routes: [{ hash: "college-briefing", name: "reports-table" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedMyCollegeReports(page, false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── My College: a college's page, every section open (S370 UI pass) ───────
     The cobi target stops at the scope question. These pick a college through
     the page's own controls with each read stood in (seedMyCollegePage). */
  "my-college-page": {
    file: "index.html",
    title: "My College: one college's page, every section open",
    routes: [{ hash: "college-briefing", name: "college-page" }],
    widths: [320, 390, 1440],
    seed: (page) => seedMyCollegePage(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── College Identity: the roster with both reads stood in (S371 UI pass) ──
     The cobi target paints the failed-read notice: the sandbox reaches no
     database. These seed the table a reader uses (seedCollegeIdentity). */
  "college-identity-roster": {
    file: "index.html",
    title: "College Identity: the roster and the live contact findings",
    routes: [{ hash: "college-identity", name: "roster" }],
    widths: [320, 390, 1440],
    seed: (page) => seedCollegeIdentity(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "college-identity-roster-dark": {
    file: "index.html",
    title: "College Identity: the roster and the live contact findings, dark",
    routes: [{ hash: "college-identity", name: "roster" }],
    widths: [320, 390, 1440],
    seed: (page) => seedCollegeIdentity(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "my-college-page-dark": {
    file: "index.html",
    title: "My College: one college's page, every section open, dark",
    routes: [{ hash: "college-briefing", name: "college-page" }],
    widths: [320, 390, 1440],
    seed: (page) => seedMyCollegePage(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "my-college-rollup": {
    file: "index.html",
    title: "My College: every college, a total in use over the list it filters",
    routes: [{ hash: "college-briefing", name: "roll-up" }],
    widths: [320, 390, 1440],
    seed: (page) => seedMyCollegeRollup(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "my-college-rollup-dark": {
    file: "index.html",
    title: "My College: every college, a total in use over the list it filters, dark",
    routes: [{ hash: "college-briefing", name: "roll-up" }],
    widths: [320, 390, 1440],
    seed: (page) => seedMyCollegeRollup(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── CPL Pathways: a harvested catalog record (S334) ──────────────────────
     The ROEP program view opens from the pathway selector, so the cobi sweep,
     which lands on the tab's first pathway, never paints it. One target per
     theme, seeded through the selector the reader uses, on the record with the
     most on screen (Cerritos Ironworker: an option fork, every CPL kind). */
  /* The Common CR Reference's Progress view (S437): the Commons' dash for the reference,
     drawn once the module, the definitions, the run log and the Commons figures are in. The
     cobi sweep lands on the List, so the view needs its own target. */
  /* ── COCI Lookup: the Courses List (S542, the Catalog Commons' shared List) ──
     Every local course in COCI banded by M-ID, an Identities drawer open; one per theme. */
  "coci-lookup-list": {
    file: "index.html",
    title: "Courses and Programs: the Courses List, banded by M-ID, its line and folded summary, a course's side panel, an Identities drawer open",
    routes: [{ hash: "coci-lookup", name: "list" }],
    widths: [390, 768, 1440],
    seed: (page) => seedCociList(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "coci-lookup-list-dark": {
    file: "index.html",
    title: "Courses and Programs: the Courses List, dark",
    routes: [{ hash: "coci-lookup", name: "list-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCociList(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The Credentials list with an ASE certification open: its credit at every college in the sidebar ──
     commons_ase.js, drawn by commons_canonical_lists.js; measured on one credential and on the ASE rows together. */
  "commons-ase": {
    file: "index.html",
    title: "CPL Commons: the Credentials list, one ASE certification at every college",
    routes: [{ hash: "commons/lists/credentials/ASE%20A5%3A%20Brakes", name: "ase-a5" }, { hash: "commons/lists/credentials/Automotive%20Service%20Excellence", name: "ase-rows" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsAse(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The canonical lists (#commons/lists): the Subjects list with Curate open (P0.3, commons_save.js saves) ── */
  "commons-lists-crs": {
    file: "index.html",
    title: "CPL Commons: Credit Recs, the queue for groups with no rule or decision",
    routes: [{ hash: "commons/lists/crs/open", name: "lists-crs-open" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsCrs(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-paths": {
    file: "index.html",
    title: "CPL Commons canonical lists: Exhibits at one CPL type, a title with two chips open",
    routes: [{ hash: "commons/lists/exhibits/path/ic", name: "lists-exhibits-paths" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsPaths(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-paths-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: Exhibits at one CPL type, a title with two chips open, dark",
    routes: [{ hash: "commons/lists/exhibits/path/ic", name: "lists-exhibits-paths-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsPaths(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-taught": {
    file: "index.html",
    title: "CPL Commons canonical lists: credentials learning partners teach, one open",
    routes: [{ hash: "commons/lists/credentials/taught", name: "lists-taught" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsTaught(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-taught-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: credentials learning partners teach, one open, dark",
    routes: [{ hash: "commons/lists/credentials/taught", name: "lists-taught-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsTaught(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-ai": {
    file: "index.html",
    title: "CPL Commons canonical lists: AI Assist for every list, with its prompt, key numbers open",
    routes: [{ hash: "commons/lists/subjects", name: "lists-ai" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsDesk(page, "light", "ai"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-ai-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: AI Assist for every list, with its prompt, key numbers open, dark",
    routes: [{ hash: "commons/lists/subjects", name: "lists-ai-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsDesk(page, "dark", "ai"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-job": {
    file: "index.html",
    title: "CPL Commons canonical lists: a job worked on its own list, the list filtered to it",
    routes: [{ hash: "commons/lists/courses/job/misfile", name: "lists-job" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsJob(page, "light", "courses/job/misfile", false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-hand": {
    file: "index.html",
    title: "CPL Commons canonical lists: a term report handed over in the job's own panel, signed in",
    routes: [{ hash: "commons/lists/courses/job/terms", name: "lists-hand" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsHand(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-hand-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: a term report handed over in the job's own panel, dark",
    routes: [{ hash: "commons/lists/courses/job/terms", name: "lists-hand-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsHand(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-round-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: the job round with its form open on a split, dark",
    routes: [{ hash: "commons/lists/courses/job/misfile", name: "lists-round-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsRound(page, "dark", "misfile"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-confirm": {
    file: "index.html",
    title: "CPL Commons canonical lists: a common subject to confirm, with one of its courses given its own answer",
    routes: [{ hash: "commons/lists/courses/job/confirm", name: "lists-confirm" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsRound(page, "light", "confirm"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-foldlook": {
    file: "index.html",
    title: "CPL Commons canonical lists: a common course held from a C-ID fold, with one of its local courses given its own answer",
    routes: [{ hash: "commons/lists/courses/job/foldlook", name: "lists-foldlook" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsRound(page, "light", "foldlook"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-nosubj": {
    file: "index.html",
    title: "CPL Commons canonical lists: a credential with no common subject, its form open from a guess",
    routes: [{ hash: "commons/lists/exhibits/job/nosubj", name: "lists-nosubj" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsRound(page, "light", "nosubj"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-codes": {
    file: "index.html",
    title: "CPL Commons canonical lists: a local subject code looked up, its form open",
    routes: [{ hash: "commons/lists/subjects/job/codes", name: "lists-codes" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsRound(page, "light", "codes"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-codes-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: a local subject code looked up, dark",
    routes: [{ hash: "commons/lists/subjects/job/codes", name: "lists-codes-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsRound(page, "dark", "codes"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-job-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: a job whose items sit beside the list, dark",
    routes: [{ hash: "commons/lists/course_slos/job/hunts", name: "lists-job-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsJob(page, "dark", "course_slos/job/hunts", false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-prompt": {
    file: "index.html",
    title: "CPL Commons canonical lists: a job's prompt for the bot that owns it",
    routes: [{ hash: "commons/lists/courses/job/confirm", name: "lists-prompt" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsJob(page, "light", "courses/job/confirm", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-prompt-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: a job's prompt for the bot that owns it, dark",
    routes: [{ hash: "commons/lists/courses/job/confirm", name: "lists-prompt-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsJob(page, "dark", "courses/job/confirm", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-phase": {
    file: "index.html",
    title: "College Collections: the Phase 1 bar with its Details open",
    routes: [{ hash: "commons/lists/courses", name: "lists-phase" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsPhase(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-phase-dark": {
    file: "index.html",
    title: "College Collections: the Phase 1 bar with its Details open, dark",
    routes: [{ hash: "commons/lists/courses", name: "lists-phase-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsPhase(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-arrange": {
    file: "index.html",
    title: "CPL Commons canonical lists: Arrange lists, one list hidden, key numbers open",
    routes: [{ hash: "commons/lists/subjects", name: "lists-arrange" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsDesk(page, "light", "arrange"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-arrange-dark": {
    file: "index.html",
    title: "CPL Commons canonical lists: Arrange lists, one list hidden, key numbers open, dark",
    routes: [{ hash: "commons/lists/subjects", name: "lists-arrange-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsDesk(page, "dark", "arrange"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-assist": {
    file: "index.html",
    title: "CPL Commons: the Courses list, a row's Details card led by the AI Assist button",
    routes: [{ hash: "commons/lists/courses", name: "lists-courses-assist" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsAssist(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-assist-dark": {
    file: "index.html",
    title: "CPL Commons: the Courses list, a row's Details card led by the AI Assist button, dark",
    routes: [{ hash: "commons/lists/courses", name: "lists-courses-assist" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsAssist(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-exhibits": {
    file: "index.html",
    title: "CPL Commons: the Exhibits list, Waiting for a title, signed in, with Curate open",
    routes: [{ hash: "commons/lists/exhibits/titles", name: "lists-exhibits-titles" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsExhibits(page, "light", "titles"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-exhibits-look": {
    file: "index.html",
    title: "CPL Commons: the Exhibits list, Another look, signed in, with Curate open",
    routes: [{ hash: "commons/lists/exhibits/look", name: "lists-exhibits-look" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsExhibits(page, "light", "look"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-exhibits-rename": {
    file: "index.html",
    title: "CPL Commons: the Exhibits list, Waiting for a rename, signed in, with Curate open",
    routes: [{ hash: "commons/lists/exhibits/rename", name: "lists-exhibits-rename" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsExhibits(page, "light", "rename"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-exhibits-rename-dark": {
    file: "index.html",
    title: "CPL Commons: the Exhibits list, Waiting for a rename, dark, signed in, with Curate open",
    routes: [{ hash: "commons/lists/exhibits/rename", name: "lists-exhibits-rename-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsExhibits(page, "dark", "rename"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-exhibits-dark": {
    file: "index.html",
    title: "CPL Commons: the Exhibits list, Waiting for a title, signed in, with Curate open, dark",
    routes: [{ hash: "commons/lists/exhibits/titles", name: "lists-exhibits-titles" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsExhibits(page, "dark", "titles"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-offerings": {
    file: "index.html",
    title: "CPL Commons: Learning partner offerings (CAEP), matched to a credential",
    routes: [{ hash: "commons/lists/offerings/credential", name: "lists-offerings" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOfferings(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // The list inside the Subjects card, with its two number columns. It draws as the offerings list does.
  "commons-lists-held": {
    file: "index.html",
    title: "CPL Commons: Local subject codes, held",
    routes: [{ hash: "commons/lists/held_codes", name: "lists-held" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOfferings(page, "light", "commons/lists/held_codes"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // One card, two lists (Sam, 2026-12-26): the learning outcomes by course and by statement, the program outcomes the same way.
  "commons-lists-slos": {
    file: "index.html",
    title: "College Collections: the SLO card, by course",
    routes: [{ hash: "commons/lists/course_slos", name: "lists-slos" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOutcomes(page, "light", "course_slos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-unique-slos": {
    file: "index.html",
    title: "College Collections: the SLO card, by statement",
    routes: [{ hash: "commons/lists/slos", name: "lists-unique-slos" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOutcomes(page, "light", "slos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-unique-slos-dark": {
    file: "index.html",
    title: "College Collections: the SLO card, by statement, dark",
    routes: [{ hash: "commons/lists/slos", name: "lists-unique-slos-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOutcomes(page, "dark", "slos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-unique-plos": {
    file: "index.html",
    title: "College Collections: the PLO card, by statement",
    routes: [{ hash: "commons/lists/plos", name: "lists-unique-plos" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOutcomes(page, "light", "plos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-plos-dark": {
    file: "index.html",
    title: "College Collections: the PLO card, by program, dark",
    routes: [{ hash: "commons/lists/program_plos", name: "lists-plos-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOutcomes(page, "dark", "program_plos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // The colleges' own codes, under one common subject so a curated row, an open one and the pressed filter all draw.
  "commons-lists-local-codes": {
    file: "index.html",
    title: "CPL Commons: Local subject codes",
    routes: [{ hash: "commons/lists/local_codes/under/ARTS", name: "lists-local-codes" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOfferings(page, "light", "commons/lists/local_codes/under/ARTS"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // One code by its own address, its courses drawn and the button for the rest (325 of them), in the dark theme.
  "commons-lists-one-code": {
    file: "index.html",
    title: "CPL Commons: one local subject code and its courses",
    routes: [{ hash: "commons/lists/local_codes/at/mt_san_antonio/VOC", name: "lists-one-code" }],
    widths: [390, 1440],
    seed: async (page) => { await seedCommonsOfferings(page, "dark", "commons/lists/local_codes/at/mt_san_antonio/VOC"); await page.waitForSelector("#ccol-code-all"); },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // One common course in its editor, by its own address, the form open, in the dark theme.
  "commons-lists-course-editor": {
    file: "index.html",
    title: "CPL Commons: correct a common course",
    routes: [{ hash: "commons/lists/courses/job/course/POLS%20M1007", name: "lists-course-editor" }],
    widths: [390, 1440],
    seed: async (page) => { await page.route(/\/kb_curation/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
      await page.reload({ waitUntil: "domcontentloaded" });   /* the page had already asked, and been refused */
      await seedCommonsOfferings(page, "dark", "commons/lists/courses/job/course/POLS%20M1007");
      await page.evaluate(() => { const x = document.querySelector("#commons-root #ccol-job-show"); if (x) x.click(); });
      await page.waitForSelector("#ccol-round .ccol-ai-name", { timeout: 60000 });   /* the form draws for a signed-in reviewer */
      await page.evaluate(() => { const S = window.CPL_SESSION, s = { email: "reviewer@example.org", access_token: "check" }; S.get = () => s; S.isFresh = () => true; window.dispatchEvent(new Event("cpl-session-changed")); });
      await page.waitForSelector("#ccol-round-answer", { timeout: 60000 }); },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // One exhibit title in its editor, by its own address, with a name typed that is a title already: both titles on the screen before the join.
  "commons-lists-replace": {
    file: "index.html",
    title: "CPL Commons: find and replace in exhibit titles, one change shown",
    routes: [{ hash: "commons/lists/exhibits/job/replace", name: "lists-replace" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsReplace(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-replace-dark": {
    file: "index.html",
    title: "CPL Commons: find and replace in exhibit titles, one change shown, dark theme",
    routes: [{ hash: "commons/lists/exhibits/job/replace", name: "lists-replace-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsListsReplace(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-title-editor": {
    file: "index.html",
    title: "CPL Commons: correct an exhibit title",
    routes: [{ hash: "commons/lists/exhibits/job/title/ASE%20A1%3A%20Engine%20Repair", name: "lists-title-editor" }],
    widths: [390, 1440],
    seed: async (page) => { await page.route(/\/kb_curation/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
      await page.reload({ waitUntil: "domcontentloaded" });   /* the page had already asked, and been refused */
      await seedCommonsOfferings(page, "dark", "commons/lists/exhibits/job/title/ASE%20A1%3A%20Engine%20Repair");
      await page.evaluate(() => { const x = document.querySelector("#commons-root #ccol-job-show"); if (x) x.click(); });
      await page.waitForSelector("#ccol-round .ccol-ai-name", { timeout: 60000 });   /* the form draws for a signed-in reviewer */
      await page.evaluate(() => { const S = window.CPL_SESSION, s = { email: "reviewer@example.org", access_token: "check" }; S.get = () => s; S.isFresh = () => true; window.dispatchEvent(new Event("cpl-session-changed")); });
      await page.waitForSelector("#ccol-round-name", { timeout: 60000 });
      await page.evaluate(() => { const o = window.CPL_CREDENTIAL_REFERENCE.unified_titles.filter((r) => (r.raw_variants || []).length > 5 && r.ut !== "ASE A1: Engine Repair")[0], n = document.querySelector("#ccol-round-name");
        n.value = o.ut; n.dispatchEvent(new Event("input", { bubbles: true })); });
      await page.waitForSelector(".ccol-round-reach p"); },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // The subject titles noncredit programs print, and a common subject's details with what the handbook says of it.
  "commons-lists-noncredit-titles": {
    file: "index.html",
    title: "CPL Commons: Noncredit subject titles",
    routes: [{ hash: "commons/lists/noncredit_titles", name: "lists-noncredit-titles" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsOfferings(page, "light", "commons/lists/noncredit_titles"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists-subject-handbook": {
    file: "index.html",
    title: "CPL Commons: a common subject with what the handbook says of it",
    routes: [{ hash: "commons/lists/subjects/look", name: "lists-subject-handbook" }],
    widths: [390, 1440],
    seed: async (page) => { await seedCommonsOfferings(page, "dark", "commons/lists/subjects/look"); await page.evaluate(() => document.querySelector("#commons-root .ccol-table tbody .ccol-item-btn").click()); await page.waitForTimeout(300); },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-lists": {
    file: "index.html",
    title: "CPL Commons: the canonical lists, Subjects with Curate open",
    routes: [{ hash: "commons/lists/subjects", name: "lists-subjects-curate" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsLists(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-ase-dark": {
    file: "index.html",
    title: "CPL Commons: the Credentials list, one ASE certification, dark",
    routes: [{ hash: "commons/lists/credentials/ASE%20A5%3A%20Brakes", name: "ase-a5-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsAse(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* College Collections at #commons, signed out, with everything it can open opened (CC step 8). */
  "commons-home": {
    file: "index.html",
    title: "College Collections at #commons, signed out: numbers, Phase 1 details and AI Assist open",
    routes: [{ hash: "commons", name: "commons-home" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsHome(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-home-dark": {
    file: "index.html",
    title: "College Collections at #commons, signed out: numbers, Phase 1 details and AI Assist open, dark",
    routes: [{ hash: "commons", name: "commons-home-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsHome(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-vision": {
    file: "index.html",
    title: "College Collections: the Vision Statement open",
    routes: [{ hash: "commons", name: "commons-vision" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsWords(page, "light", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-vision-dark": {
    file: "index.html",
    title: "College Collections: the Vision Statement open, dark",
    routes: [{ hash: "commons", name: "commons-vision-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsWords(page, "dark", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-how": {
    file: "index.html",
    title: "College Collections: the procedures open",
    routes: [{ hash: "commons/lists/procedures", name: "commons-how" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsHow(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-how-dark": {
    file: "index.html",
    title: "College Collections: the procedures open, dark",
    routes: [{ hash: "commons/lists/procedures", name: "commons-how-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsHow(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-cover": {
    file: "index.html",
    title: "College Collections: the first slide",
    routes: [{ hash: "commons/lists/slides", name: "commons-slides-cover" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "cover", "College Collections"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-cards": {
    file: "index.html",
    title: "College Collections: the slide of what is collected",
    routes: [{ hash: "commons/lists/slides/programs", name: "commons-slides-cards" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "programs", "Programs, courses and learning outcomes"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-steps": {
    file: "index.html",
    title: "College Collections: the slide of seven steps",
    routes: [{ hash: "commons/lists/slides/steps", name: "commons-slides-steps" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "steps", "Seven steps to a shared answer"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-steps-dark": {
    file: "index.html",
    title: "College Collections: the slide of seven steps, dark",
    routes: [{ hash: "commons/lists/slides/steps", name: "commons-slides-steps-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "dark", "steps", "Seven steps to a shared answer"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-pathway": {
    file: "index.html",
    title: "College Collections: the slide of the example pathway",
    routes: [{ hash: "commons/lists/slides/pathway", name: "commons-slides-pathway" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "pathway", "Cerritos College ironworker pathway, high school to supervisor"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-pathway-dark": {
    file: "index.html",
    title: "College Collections: the slide of the example pathway, dark",
    routes: [{ hash: "commons/lists/slides/pathway", name: "commons-slides-pathway-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "dark", "pathway", "Cerritos College ironworker pathway, high school to supervisor"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-schema": {
    file: "index.html",
    title: "College Collections: the slide of the database schema, a key pressed",
    routes: [{ hash: "commons/lists/slides/schema", name: "commons-slides-schema" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSchema(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-schema-dark": {
    file: "index.html",
    title: "College Collections: the slide of the database schema, a key pressed, dark",
    routes: [{ hash: "commons/lists/slides/schema", name: "commons-slides-schema-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSchema(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-figures": {
    file: "index.html",
    title: "College Collections: the slide of figures",
    routes: [{ hash: "commons/lists/slides/figures", name: "commons-slides-figures" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "figures", "Results for students and colleges"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-bridge": {
    file: "index.html",
    title: "College Collections: the slide that joins courses to credentials",
    routes: [{ hash: "commons/lists/slides/bridge", name: "commons-slides-bridge" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "bridge", "Courses connected to credentials for equal access"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-lifecycle": {
    file: "index.html",
    title: "College Collections: the slide on the life of an M-ID",
    routes: [{ hash: "commons/lists/slides/lifecycle", name: "commons-slides-lifecycle" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "lifecycle", "The life of an M-ID"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-review": {
    file: "index.html",
    title: "College Collections: the slide of a credit review, for credit from another college",
    routes: [{ hash: "commons/lists/slides/review", name: "commons-slides-review" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "review", "One shared course list behind every credit decision"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-review-dark": {
    file: "index.html",
    title: "College Collections: the slide of a credit review, dark",
    routes: [{ hash: "commons/lists/slides/review", name: "commons-slides-review-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "dark", "review", "One shared course list behind every credit decision"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-doors": {
    file: "index.html",
    title: "College Collections: the slide of three doors to one shared course list",
    routes: [{ hash: "commons/lists/slides/doors", name: "commons-slides-doors" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "doors", "Three doors to one shared course list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-governance": {
    file: "index.html",
    title: "College Collections: the data governance slide, with its planned partner line",
    routes: [{ hash: "commons/lists/slides/governance", name: "commons-slides-governance" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "governance", "Data governance"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-systems": {
    file: "index.html",
    title: "College Collections: the slide of the state's systems",
    routes: [{ hash: "commons/lists/slides/systems", name: "commons-slides-systems" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "systems", "Systems and partners across California"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-partners": {
    file: "index.html",
    title: "College Collections: the slide of transfer and career partners",
    routes: [{ hash: "commons/lists/slides/partners", name: "commons-slides-partners" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "partners", "Partners in transfer and careers"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-close": {
    file: "index.html",
    title: "College Collections: the closing slide",
    routes: [{ hash: "commons/lists/slides/close", name: "commons-slides-close" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "light", "close", "Bringing Vision 2030 together"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-slides-cards-dark": {
    file: "index.html",
    title: "College Collections: the slide of what is collected, dark",
    routes: [{ hash: "commons/lists/slides/programs", name: "commons-slides-cards-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsSlides(page, "dark", "programs", "Programs, courses and learning outcomes"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-why": {
    file: "index.html",
    title: "College Collections: a card's line shown",
    routes: [{ hash: "commons", name: "commons-why" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsWords(page, "light", false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-why-dark": {
    file: "index.html",
    title: "College Collections: a card's line shown, dark",
    routes: [{ hash: "commons", name: "commons-why-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsWords(page, "dark", false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-bar": {
    file: "index.html",
    title: "CPL Commons: the Collect bar open at its Outlines tab",
    routes: [{ hash: "commons/bar/outlines", name: "bar-outlines" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsBar(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-bar-dark": {
    file: "index.html",
    title: "CPL Commons: the Collect bar open at its Outlines tab, dark",
    routes: [{ hash: "commons/bar/outlines", name: "bar-outlines-dark" }],
    widths: [390, 1280],
    seed: (page) => seedCommonsBar(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-bar-gather": {
    file: "index.html",
    title: "CPL Commons: Gather in the Collect bar's More tab",
    routes: [{ hash: "commons/bar/more/gather?w=adapt", name: "bar-gather" }],
    widths: [390, 1280],
    seed: (page) => seedGather(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-bar-gather-dark": {
    file: "index.html",
    title: "CPL Commons: Gather in the Collect bar's More tab, dark",
    routes: [{ hash: "commons/bar/more/gather?w=adapt", name: "bar-gather-dark" }],
    widths: [390, 1280],
    seed: (page) => seedGather(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The Commons data dashboard, slice 1 (#3215): the statewide figures and the college list ──
     commons_data.js, opened from #collect; measured on the whole list and on one figure's filtered list. */
  "commons-data": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, every college",
    routes: [{ hash: "collect", name: "data-all" }, { hash: "collect/slo", name: "data-slo" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsData(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, dark",
    routes: [{ hash: "collect", name: "data-all-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsData(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The Commons data dashboard, slice 2 (#3215): a college's row opened in place, and its side panel ── */
  "commons-data-row": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, one college's row open",
    routes: [{ hash: "collect", name: "data-row" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataOpen(page, "light", "row"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-row-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, one college's row open, dark",
    routes: [{ hash: "collect", name: "data-row-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataOpen(page, "dark", "row"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-panel": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, one college's side panel",
    routes: [{ hash: "collect/college/san-jose-city-college", name: "data-panel" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataOpen(page, "light", "panel"),
    /* The panel is a non-modal dialog (#3310): the page beside it stays live. A real click on the list behind it
       works with the panel open (main had it inert, so the click landed on nothing), and Escape closes it and returns
       the focus to the list. jsdom cannot see what a click lands on; this pass can. */
    keyboard: async (page) => {
      const out = [];
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForTimeout(150);
      const pt = (sel) => page.evaluate((q) => {
        const w = Array.from(document.querySelectorAll(q)).find((e) => !e.closest("#cdd-panel") && !/San Jose City/.test(e.textContent));
        w.scrollIntoView({ block: "center" });
        const r = w.getBoundingClientRect(), x = r.left + 4, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
        return { x: x, y: y, name: w.textContent, lands: !!hit && (hit === w || w.contains(hit)) };
      }, sel);
      const w = await pt("#cdd-colleges [data-expand]");
      await page.mouse.click(w.x, w.y);
      await page.waitForTimeout(200);
      const swapped = await page.evaluate(() => ({ open: !document.getElementById("cdd-panel").hasAttribute("hidden"), h: document.getElementById("cdd-panel-h").textContent,
        hash: location.hash, inert: document.querySelectorAll("[inert]").length }));
      out.push({ name: "with the panel open, a real click on a college word in the list replaces the panel's college", ok: w.lands && swapped.open && swapped.h === w.name && swapped.inert === 0 && /\/college\//.test(swapped.hash),
        detail: JSON.stringify({ lands: w.lands, word: w.name, now: swapped }) });
      const s = await pt('button.cdd-sort[data-sort="name"]');
      await page.mouse.click(s.x, s.y);
      await page.waitForTimeout(200);
      const sorted = await page.evaluate(() => /^Sorted by college, A to Z/.test(document.getElementById("cdd-sortline").textContent) && !document.getElementById("cdd-panel").hasAttribute("hidden"));
      out.push({ name: "with the panel open, a real click on a column heading sorts the list", ok: s.lands && sorted, detail: "lands " + s.lands + ", sorted " + sorted });
      await page.keyboard.press("Escape");
      const closed = await page.evaluate(() => ({ hidden: document.getElementById("cdd-panel").hasAttribute("hidden"), back: !!(document.activeElement && document.activeElement.closest("#cdd-colleges")) }));
      out.push({ name: "Escape closes the side panel and returns the focus to the list", ok: closed.hidden && closed.back, detail: JSON.stringify(closed) });
      return out;
    },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-panel-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, one college's side panel, dark",
    routes: [{ hash: "collect/college/san-jose-city-college", name: "data-panel-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataOpen(page, "dark", "panel"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The noncredit category picker (nc_cip_picker.js), a reviewer signed in, one program's form open ── */
  "nc-category-picker": {
    file: "index.html",
    title: "CIP Codes: the noncredit category picker on a college's programs, signed in",
    routes: [{ hash: "cip-crosswalk", name: "nc-picker" }],
    widths: [390, 1440],
    seed: (page) => seedNcPicker(page, "light"),
  },
  "nc-category-picker-dark": {
    file: "index.html",
    title: "CIP Codes: the noncredit category picker, dark",
    routes: [{ hash: "cip-crosswalk", name: "nc-picker-dark" }],
    widths: [390, 1440],
    seed: (page) => seedNcPicker(page, "dark"),
  },
  /* ── Hand it over in place (Sam, 2026-11-20): a course's panel on the front page, a college's pane ──
     commons_handover.js. Measured signed in (the drop box, the link, the pasted data, the API boxes) and signed out
     (the sign-in line), light and dark, and the panel's keyboard: Escape closes it and the focus goes back to the
     course that names it. */
  "commons-handover": {
    file: "index.html",
    title: "CPL Commons: hand it over, one course's panel, signed in",
    routes: [{ hash: "commons/course/CCC000400628", name: "handover-course" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedHandover(page, "light", "course", true),
    keyboard: async (page) => {
      const out = [];
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForTimeout(150);
      /* A course's panel opens from its address; its own Next steps to another course. */
      await page.click("#cho-next");
      await page.waitForTimeout(200);
      const stepped = await page.evaluate(() => ({ h: document.getElementById("cho-panel-h").textContent, hash: location.hash }));
      out.push({ name: "Next opens the next course in the panel", ok: stepped.hash !== "#commons/course/CCC000400628" && /^#commons\/course\/CCC\d+$/.test(stepped.hash), detail: JSON.stringify(stepped) });
      await page.keyboard.press("Escape");
      const shut = await page.evaluate(() => ({ hidden: document.getElementById("cho-panel").hasAttribute("hidden"), hash: location.hash,
        home: !!(document.activeElement && document.activeElement.matches && document.activeElement.matches("#commons-root .ccol-tab[aria-current]")) }));
      out.push({ name: "Escape closes the course's panel, puts the address back and the focus on the open list", ok: shut.home && shut.hidden && shut.hash === "#commons/lists/subjects", detail: JSON.stringify(shut) });
      return out;
    },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-handover-dark": {
    file: "index.html",
    title: "CPL Commons: hand it over, one course's panel, signed in, dark",
    routes: [{ hash: "commons/course/CCC000400628", name: "handover-course-dark" }],
    widths: [390, 1440],
    seed: (page) => seedHandover(page, "dark", "course", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-handover-signed-out": {
    file: "index.html",
    title: "CPL Commons: hand it over, one course's panel, signed out",
    routes: [{ hash: "commons/course/CCC000400628", name: "handover-course-signed-out" }],
    widths: [390, 1440],
    seed: (page) => seedHandover(page, "light", "course", false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-handover-college": {
    file: "index.html",
    title: "CPL Commons: hand it over, a college's pane in College Data Collection, signed in",
    routes: [{ hash: "collect/outlines-blocked/college/north-orange-continuing-education/handover", name: "handover-college" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedHandover(page, "light", "college", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-handover-college-dark": {
    file: "index.html",
    title: "CPL Commons: hand it over, a college's pane, signed in, dark",
    routes: [{ hash: "collect/outlines-blocked/college/north-orange-continuing-education/handover", name: "handover-college-dark" }],
    widths: [390, 1440],
    seed: (page) => seedHandover(page, "dark", "college", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The Commons data dashboard, slice 3 (#3215): the data dictionary and the API checklist, each its own view ── */
  "commons-data-dictionary": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, the data dictionary",
    routes: [{ hash: "collect/dictionary", name: "data-dictionary" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "dictionary"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-dictionary-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, the data dictionary, dark",
    routes: [{ hash: "collect/dictionary", name: "data-dictionary-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "dictionary"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-apis": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, the API checklist",
    routes: [{ hash: "collect/apis", name: "data-apis" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "apis"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* S763: the Collect hunt rows, every source COBI cannot read (commons_hunts.js; Sam, 2026-12-02). */
  "commons-data-hunts": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, sources COBI cannot read yet",
    routes: [{ hash: "collect/hunts", name: "data-hunts" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "hunts"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* #3310: Data elements and sharing, the data dictionary by sharing class (commons_data_sharing.js). */
  "commons-data-sharing": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, data elements and sharing",
    routes: [{ hash: "collect/sharing", name: "data-sharing" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "sharing"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-sharing-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, data elements and sharing, dark",
    routes: [{ hash: "collect/sharing", name: "data-sharing-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "sharing"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* #3310 item 5: the statewide integration view (commons_data_integrations.js). */
  "commons-data-integrations": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, integrations",
    routes: [{ hash: "collect/integrations", name: "data-integrations" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "integrations"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-integrations-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, integrations, dark",
    routes: [{ hash: "collect/integrations", name: "data-integrations-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "integrations"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* #3360: the ETA clock, a preview at its own address (commons_eta_clock.js). */
  "commons-data-eta": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, the ETA clock",
    routes: [{ hash: "collect/eta", name: "data-eta" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "eta"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-eta-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, the ETA clock, dark",
    routes: [{ hash: "collect/eta", name: "data-eta-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "eta"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* S661: the full College Collections ETA in the side panel, and a college's CPL Pathways framed there. */
  "commons-data-clock": {
    file: "index.html",
    title: "College Collections: the Collection ETA, reached by its old address",
    routes: [{ hash: "collect/clock", name: "data-clock" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "clock"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-pathways": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, a college's CPL Pathways in the side panel",
    routes: [{ hash: "collect/college/cerritos-college/pathways", name: "data-pathways" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "pathways"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* S648: the district roll-up, a fourth view of College Data Collection. */
  "commons-data-districts": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, colleges by district",
    routes: [{ hash: "collect/districts", name: "data-districts" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "districts"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-districts-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, colleges by district, dark",
    routes: [{ hash: "collect/districts", name: "data-districts-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "districts"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* S650: the views and panes added since (#3261, this PR): Colleges with collected SLOs, and the catalog pane whose
     displayed link is split from the capture root (Copper Mountain). */
  "commons-data-slos": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, colleges with collected SLOs",
    routes: [{ hash: "collect/slos", name: "data-slos" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "slos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* S755: COR still needed, every college by what its course outline of record still needs (#collect/outlines-blocked). */
  "commons-data-cor": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, COR still needed",
    routes: [{ hash: "collect/outlines-blocked", name: "data-cor" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "outlines-blocked"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-cor-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, COR still needed, dark",
    routes: [{ hash: "collect/outlines-blocked", name: "data-cor-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "outlines-blocked"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-slos-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, colleges with collected SLOs, dark",
    routes: [{ hash: "collect/slos", name: "data-slos-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "slos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* S712: one course of the outlines to find by hand, its hand-over pane open beside the SLOs view. The route names
     the list's first course as kb/status/outline_hunt.json stood on 2026-11-23; a nightly rebuild that drops it
     repairs the address to the view, which is then checked without the pane. */
  "commons-data-outline": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, a course outline to find, its hand-over pane",
    routes: [{ hash: "collect/slos/outline/antelope-valley-college-aj-207", name: "data-outline" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataView(page, "light", "slos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-outline-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, a course outline to find, its hand-over pane, dark",
    routes: [{ hash: "collect/slos/outline/antelope-valley-college-aj-207", name: "data-outline-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "slos"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-catalog": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, a catalog pane with its link split from the capture root",
    routes: [{ hash: "collect/college/copper-mountain-college/catalog", name: "data-catalog" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCommonsDataOpen(page, "light", "catalog"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "commons-data-apis-dark": {
    file: "index.html",
    title: "CPL Commons: the data dashboard, the API checklist, dark",
    routes: [{ hash: "collect/apis", name: "data-apis-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCommonsDataView(page, "dark", "apis"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── COCI Lookup: the Common Course Reference's Progress page (S559) ── */
  "coci-lookup-progress": {
    file: "index.html",
    title: "Courses and Programs: Progress, the Common Course Reference's opened page",
    routes: [{ hash: "coci-lookup/progress", name: "progress" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCociProgress(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "coci-lookup-progress-dark": {
    file: "index.html",
    title: "Courses and Programs: Progress, dark",
    routes: [{ hash: "coci-lookup/progress", name: "progress-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCociProgress(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // The front page and Sierra's guide (Sam, 2026-12-27), counted; cobi:cpl-pathways measures the front page as it stands
  // when no list can be read.
  "cpl-pathways-front": {
    file: "index.html",
    title: "CPL Pathways: the front page",
    routes: [{ hash: "cpl-pathways", name: "front" }],
    widths: [320, 390, 768, 1024, 1440],
    seed: (page) => seedPathways(page, "light", "front", "Student"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-links": {
    file: "index.html",
    title: "CPL Pathways: Resource Links, open",
    routes: [{ hash: "cpl-pathways", name: "links" }],
    widths: [320, 390, 768, 1024, 1440],
    seed: async (page) => { await seedPathways(page, "light", "front", "Student"); await pressWords(page, ["Resource Links"]); },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-links-dark": {
    file: "index.html",
    title: "CPL Pathways: Resource Links, open, dark",
    routes: [{ hash: "cpl-pathways", name: "links-dark" }],
    widths: [390, 1440],
    seed: async (page) => { await seedPathways(page, "dark", "front", "Student"); await pressWords(page, ["Resource Links"]); },
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-front-ask": {
    file: "index.html",
    title: "CPL Pathways: Student, College or Partner, the first question of a visit",
    routes: [{ hash: "cpl-pathways", name: "front-ask" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedPathways(page, "light", "front"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-front-partner": {
    file: "index.html",
    title: "CPL Pathways: the front page, viewed as a partner",
    routes: [{ hash: "cpl-pathways", name: "front-partner" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedPathways(page, "light", "front", "Partner"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-front-dark": {
    file: "index.html",
    title: "CPL Pathways: the front page, viewed as a college, dark",
    routes: [{ hash: "cpl-pathways", name: "front-college-dark" }],
    widths: [390, 1440],
    seed: (page) => seedPathways(page, "dark", "front", "College"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-guide": {
    file: "index.html",
    title: "CPL Pathways: Guided by Sierra, the college step",
    routes: [{ hash: "cpl-pathways/guide", name: "guide-college" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedPathways(page, "light", "guide"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-guide-dark": {
    file: "index.html",
    title: "CPL Pathways: Guided by Sierra, the suggestion, dark",
    routes: [{ hash: "cpl-pathways/guide", name: "guide-end-dark" }],
    widths: [390, 1440],
    seed: (page) => seedPathways(page, "dark", "end"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-roep": {
    file: "index.html",
    title: "CPL Pathways: a program's page, viewed as a college",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158"), name: "roep-record" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedRoepRecord(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-roep-dark": {
    file: "index.html",
    title: "CPL Pathways: a program's page, its college's map term by term, dark",
    routes: [{ hash: cplpwCollege("Irvine Valley College", "record/10265/term"), name: "roep-record-term" }],
    widths: [390, 1440],
    seed: (page) => seedRoepRecord(page, "dark", "term"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // The same program as a student opens it from a List (Sam, 2026-12-27).
  "cpl-pathways-student": {
    file: "index.html",
    title: "CPL Pathways: a program, viewed as a student",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158/public"), name: "student" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedRoepRecord(page, "light", "public"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-student-dark": {
    file: "index.html",
    title: "CPL Pathways: a program, viewed as a student, dark",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158/public"), name: "student-dark" }],
    widths: [390, 1440],
    seed: (page) => seedRoepRecord(page, "dark", "public"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // What a press opens on a program's page (Sam, 2026-12-27, on the mock of the nine views).
  "cpl-pathways-way": {
    file: "index.html",
    title: "CPL Pathways: the list of what a student has, one credential ticked",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158/public"), name: "way-list" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedWay(page, "light", "list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-way-dark": {
    file: "index.html",
    title: "CPL Pathways: the list of what a student has, one credential ticked, dark",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158/public"), name: "way-list-dark" }],
    widths: [390, 1440],
    seed: (page) => seedWay(page, "dark", "list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-stop": {
    file: "index.html",
    title: "CPL Pathways: the bachelor's stop of a pathway",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158/bachelor/public"), name: "way-bachelor" }],
    widths: [390, 1440],
    seed: (page) => seedWay(page, "light", "bachelor"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-stop-dark": {
    file: "index.html",
    title: "CPL Pathways: the career stop of a pathway, dark",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158/career/public"), name: "way-career-dark" }],
    widths: [390, 1440],
    seed: (page) => seedWay(page, "dark", "career"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-schools": {
    file: "index.html",
    title: "CPL Pathways: the adult schools and noncredit programs",
    routes: [{ hash: CPLPW_SCHOOLS, name: "schools" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedSchool(page, "light", CPLPW_SCHOOLS),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-partner": {
    file: "index.html",
    title: "CPL Pathways: Cal-JAC's path, from its academy to a bachelor's degree",
    routes: [{ hash: CPLPW_PARTNER, name: "partner" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedPartner(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-partner-dark": {
    file: "index.html",
    title: "CPL Pathways: Cal-JAC's path, dark",
    routes: [{ hash: CPLPW_PARTNER, name: "partner" }],
    widths: [390, 1440],
    seed: (page) => seedPartner(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-requests-closed": {
    file: "index.html",
    title: "CPL Pathways: Credit requests, closed",
    routes: [{ hash: "cpl-pathways/requests", name: "requests" }],
    widths: [390, 1440],
    seed: (page) => seedRequests(page, "light", false),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-requests": {
    file: "index.html",
    title: "CPL Pathways: Credit requests, open with a letter",
    routes: [{ hash: "cpl-pathways/requests", name: "requests" }],
    widths: [390, 1440],
    seed: (page) => seedRequests(page, "light", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-requests-dark": {
    file: "index.html",
    title: "CPL Pathways: Credit requests, open with a letter, dark",
    routes: [{ hash: "cpl-pathways/requests", name: "requests" }],
    widths: [390, 1440],
    seed: (page) => seedRequests(page, "dark", true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-school": {
    file: "index.html",
    title: "CPL Pathways: one school's classes and where they lead",
    routes: [{ hash: CPLPW_SCHOOL, name: "school" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedSchool(page, "light", CPLPW_SCHOOL),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-school-dark": {
    file: "index.html",
    title: "CPL Pathways: one school's classes and where they lead, dark",
    routes: [{ hash: CPLPW_SCHOOL, name: "school-dark" }],
    widths: [390, 1440],
    seed: (page) => seedSchool(page, "dark", CPLPW_SCHOOL),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-classes": {
    file: "index.html",
    title: "CPL Pathways: the classes near a college that lead to a certification",
    routes: [{ hash: CPLPW_CLASSES, name: "way-classes" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedClasses(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-classes-dark": {
    file: "index.html",
    title: "CPL Pathways: the classes near a college that lead to a certification, dark",
    routes: [{ hash: CPLPW_CLASSES, name: "way-classes-dark" }],
    widths: [390, 1440],
    seed: (page) => seedClasses(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-program": {
    file: "index.html",
    title: "CPL Pathways: an ordinary program, a course open beside it",
    routes: [{ hash: cplpwCollege("Riverside City College", "record/31456/public"), name: "way-course" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedWay(page, "light", "course"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-program-dark": {
    file: "index.html",
    title: "CPL Pathways: an ordinary program, the college's credit page in the bar, dark",
    routes: [{ hash: cplpwCollege("Riverside City College", "record/31456/public"), name: "way-bar-dark" }],
    widths: [390, 1440],
    seed: (page) => seedWay(page, "dark", "bar"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // The certifications under a program's title, on its courses' cards and in one list below them (2026-12-28).
  "cpl-pathways-chips": {
    file: "index.html",
    title: "CPL Pathways: a program's certifications, its list open on one to request",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158/public"), name: "chips" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedChips(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *", ".cplpyq-chip.far"],
  },
  "cpl-pathways-chips-dark": {
    file: "index.html",
    title: "CPL Pathways: a course's certifications to adopt and to request, dark",
    routes: [{ hash: cplpwPart(CPLPW_COURSE), name: "chips-dark" }],
    widths: [390, 1440],
    seed: (page) => seedChips(page, "dark", "course"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *", ".cplpyq-chip.far"],
  },
  // A college's credentials that adult schools and noncredit programs teach toward, the programs beside them (2026-12-28).
  "cpl-pathways-taught": {
    file: "index.html",
    title: "CPL Pathways: the credentials adult schools teach toward, one with its programs beside the list",
    routes: [{ hash: CPLPW_TAUGHT, name: "taught" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedTaught(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-taught-dark": {
    file: "index.html",
    title: "CPL Pathways: the credentials adult schools teach toward, one with its programs beside the list, dark",
    routes: [{ hash: CPLPW_TAUGHT, name: "taught-dark" }],
    widths: [390, 1440],
    seed: (page) => seedTaught(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // One credential, every college's and one college's: the route, who gives credit, the classes, the skills (2026-12-30).
  "cpl-pathways-credential": {
    file: "index.html",
    title: "CPL Pathways: the EMT certification at one college, its route and who gives credit",
    routes: [{ hash: CPLPW_CRED_AT, name: "credential" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedCredential(page, "light", CPLPW_CRED_AT),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-credential-school-dark": {
    file: "index.html",
    title: "CPL Pathways: the EMT certification from one adult school's class, dark",
    routes: [{ hash: CPLPW_CRED_AT + "/class/Chino%20Valley%20Adult%20School", name: "credential-school-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCredential(page, "dark", CPLPW_CRED_AT + "/class/Chino%20Valley%20Adult%20School"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-credential-statewide-dark": {
    file: "index.html",
    title: "CPL Pathways: the EMT certification at every college, dark",
    routes: [{ hash: CPLPW_CRED, name: "credential-dark" }],
    widths: [390, 1440],
    seed: (page) => seedCredential(page, "dark", CPLPW_CRED),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // A certification no college gives credit for yet: the colleges that teach it, each with its Request (2026-12-30).
  "cpl-pathways-credential-no-credit": {
    file: "index.html",
    title: "CPL Pathways: a certification no college gives credit for, and the colleges that teach it",
    routes: [{ hash: CPLPW_NONE_AT, name: "credential-no-credit" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedNoCredit(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-credential-no-credit-dark": {
    file: "index.html",
    title: "CPL Pathways: a certification no college gives credit for, dark",
    routes: [{ hash: CPLPW_NONE_AT, name: "credential-no-credit-dark" }],
    widths: [390, 1440],
    seed: (page) => seedNoCredit(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // A course beside its program's page, Get credit below it, and the list to take along (2026-12-27).
  "cpl-pathways-course": {
    file: "index.html",
    title: "CPL Pathways: a course beside the page, as a student sees it",
    routes: [{ hash: cplpwPart(CPLPW_COURSE + "/public"), name: "part-course" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedPart(page, "light", CPLPW_COURSE + "/public", ".cplpyc-side .cplpyc-plain"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-course-dark": {
    file: "index.html",
    title: "CPL Pathways: a course beside the page, as a college sees it, dark",
    routes: [{ hash: cplpwPart(CPLPW_COURSE), name: "part-course-dark" }],
    widths: [390, 1440],
    seed: (page) => seedPart(page, "dark", CPLPW_COURSE, ".cplpyc-side .could"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-credit": {
    file: "index.html",
    title: "CPL Pathways: Get credit for one course",
    routes: [{ hash: cplpwPart(CPLPW_COURSE + "/credit/public"), name: "part-credit" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedPart(page, "light", CPLPW_COURSE + "/credit/public", ".cplpyc-bar .steps"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-credit-dark": {
    file: "index.html",
    title: "CPL Pathways: Get credit for the program, two trainings ticked, dark",
    routes: [{ hash: cplpwPart("credit/public"), name: "part-credit-dark" }],
    widths: [390, 1440],
    seed: (page) => seedPart(page, "dark", "credit/public", ".cplpyc-bar .steps", "Get credit"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-list": {
    file: "index.html",
    title: "CPL Pathways: the list to take along, two trainings on it",
    routes: [{ hash: cplpwPart("list/public"), name: "part-list" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedPart(page, "light", "list/public", ".cplpyl .sum", "Open the list"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-list-dark": {
    file: "index.html",
    title: "CPL Pathways: the list to take along, as a college sees it, dark",
    routes: [{ hash: cplpwPart("list"), name: "part-list-dark" }],
    widths: [390, 1440],
    seed: (page) => seedPart(page, "dark", "list", ".cplpyl tbody tr"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // Request Adopt beside a program's page, and Request recorded after it (2026-12-28).
  "cpl-pathways-adopt": {
    file: "index.html",
    title: "CPL Pathways: Request Adopt for one exhibit, its details shown",
    routes: [{ hash: CPLPW_ASK + "/adopt", name: "ask-one" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedAsk(page, "light", CPLPW_ASK),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-adopt-dark": {
    file: "index.html",
    title: "CPL Pathways: Request Adopt for several exhibits, dark",
    routes: [{ hash: CPLPW_ASK_MANY + "/adopt", name: "ask-many-dark" }],
    widths: [390, 1440],
    seed: (page) => seedAsk(page, "dark", CPLPW_ASK_MANY),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-sent": {
    file: "index.html",
    title: "CPL Pathways: Request recorded",
    routes: [{ hash: CPLPW_ASK_MANY + "/sent", name: "ask-sent" }],
    widths: [320, 390, 768, 1440],
    seed: (page) => seedAsk(page, "light", CPLPW_ASK_MANY, true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-sent-dark": {
    file: "index.html",
    title: "CPL Pathways: Request recorded, dark",
    routes: [{ hash: CPLPW_ASK + "/sent", name: "ask-sent-dark" }],
    widths: [390, 1440],
    seed: (page) => seedAsk(page, "dark", CPLPW_ASK, true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-letter": {
    file: "index.html",
    title: "CPL Pathways: Request recorded with its letter open",
    routes: [{ hash: CPLPW_ASK_MANY + "/sent", name: "ask-letter" }],
    widths: [390, 1440],
    seed: (page) => seedAsk(page, "light", CPLPW_ASK_MANY, "letter"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-letter-dark": {
    file: "index.html",
    title: "CPL Pathways: Request recorded with its letter open, dark",
    routes: [{ hash: CPLPW_ASK + "/sent", name: "ask-letter-dark" }],
    widths: [390, 1440],
    seed: (page) => seedAsk(page, "dark", CPLPW_ASK, "letter"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  // The pages a bachelor's stop opens where the degree's own record has not been read (2026-12-27).
  "cpl-pathways-map": {
    file: "index.html",
    title: "CPL Pathways: a course map written by hand",
    routes: [{ hash: CPLPW_MAP, name: "degree-map" }],
    widths: [320, 390, 1440],
    seed: (page) => seedDegree(page, "light", CPLPW_MAP),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-map-dark": {
    file: "index.html",
    title: "CPL Pathways: a course map written by hand, dark",
    routes: [{ hash: CPLPW_MAP, name: "degree-map-dark" }],
    widths: [390, 1440],
    seed: (page) => seedDegree(page, "dark", CPLPW_MAP),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-card": {
    file: "index.html",
    title: "CPL Pathways: a bachelor's degree's card",
    routes: [{ hash: CPLPW_CARD, name: "degree-card" }],
    widths: [320, 390, 1440],
    seed: (page) => seedDegree(page, "light", CPLPW_CARD),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-card-dark": {
    file: "index.html",
    title: "CPL Pathways: a bachelor's degree's card, dark",
    routes: [{ hash: CPLPW_CARD, name: "degree-card-dark" }],
    widths: [390, 1440],
    seed: (page) => seedDegree(page, "dark", CPLPW_CARD),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-certs": {
    file: "index.html",
    title: "CPL Pathways: a catalog record's Industry certs sidebar",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158"), name: "roep-certs" }],
    widths: [390, 1440],
    seed: (page) => seedRoepCerts(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-certs-dark": {
    file: "index.html",
    title: "CPL Pathways: a catalog record's Industry certs sidebar, dark",
    routes: [{ hash: cplpwCollege("Cerritos College", "record/42158"), name: "roep-certs-dark" }],
    widths: [390, 1440],
    seed: (page) => seedRoepCerts(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-table": {
    file: "index.html",
    title: "CPL Pathways: a record with low confidence, and its catalog check, as a college sees it",
    routes: [{ hash: cplpwCollege("Long Beach City College", "record/37305"), name: "table-low" }],
    widths: [320, 390, 1440],
    seed: (page) => seedRoepTable(page, "light", "low"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-table-dark": {
    file: "index.html",
    title: "CPL Pathways: a record read that failed, dark",
    routes: [{ hash: cplpwCollege("Norco College", "record/90001"), name: "table-failed" }],
    widths: [390, 1440],
    seed: (page) => seedRoepTable(page, "dark", "failed"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── A search, a college's page, and the List of each (Sam, 2026-12-27, on the mock of the nine views) ── */
  "cpl-pathways-search": {
    file: "index.html",
    title: "CPL Pathways: a search, with Sierra beside it",
    routes: [{ hash: "cpl-pathways/search/ironworker", name: "search" }],
    widths: [320, 390, 768, 1024, 1440],
    seed: (page) => seedFound(page, "light", "cpl-pathways/search/ironworker", "", ["Not in current catalog"]),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-search-dark": {
    file: "index.html",
    title: "CPL Pathways: a search that finds credentials, one's colleges open, viewed as a college, dark",
    routes: [{ hash: "cpl-pathways/search/welding", name: "search-dark" }],
    widths: [390, 1440],
    seed: (page) => seedFound(page, "dark", "cpl-pathways/search/welding", "College", ["See the colleges"]),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-nothing": {
    file: "index.html",
    title: "CPL Pathways: a search that finds no program, and its next step",
    routes: [{ hash: "cpl-pathways/search/underwater%20ironworker", name: "search-nothing" }],
    widths: [390, 1440],
    seed: (page) => seedFound(page, "light", "cpl-pathways/search/underwater%20ironworker"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-college": {
    file: "index.html",
    title: "CPL Pathways: a college's page, viewed as a student",
    routes: [{ hash: cplpwCollege("Cerritos College"), name: "college" }],
    widths: [320, 390, 768, 1024, 1440],
    seed: (page) => seedFound(page, "light", cplpwCollege("Cerritos College"), "Student", ["Not in current catalog"]),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-college-staff": {
    file: "index.html",
    title: "CPL Pathways: a college's page as its own staff read it, every card full",
    routes: [{ hash: cplpwCollege("Cerritos College"), name: "college-staff" }],
    widths: [320, 390, 768, 1024, 1440],
    seed: (page) => seedFound(page, "light", cplpwCollege("Cerritos College"), "College"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-college-panel": {
    file: "index.html",
    title: "CPL Pathways: the program items for review, beside a college's page",
    routes: [{ hash: cplpwCollege("Cerritos College"), name: "college-panel" }],
    widths: [390, 1440],
    seed: (page) => seedFound(page, "light", cplpwCollege("Cerritos College"), "College", ["5 items in 2 programs"]),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-college-dark": {
    file: "index.html",
    title: "CPL Pathways: a college's page as its own staff read it, signed in, MAP's contacts beside it, dark",
    routes: [{ hash: cplpwCollege("Cerritos College"), name: "college-dark" }],
    widths: [390, 768, 1440],
    seed: (page) => seedFound(page, "dark", cplpwCollege("Cerritos College"), "College", ["See contacts"], true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-programs": {
    file: "index.html",
    title: "CPL Pathways: a college's programs as a list",
    routes: [{ hash: cplpwCollege("Cerritos College", "programs"), name: "college-list" }],
    widths: [390, 768, 1440],
    seed: (page) => seedFound(page, "light", cplpwCollege("Cerritos College", "programs")),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "cpl-pathways-programs-dark": {
    file: "index.html",
    title: "CPL Pathways: a search's programs as a list, dark",
    routes: [{ hash: "cpl-pathways/search/ironworker/programs", name: "search-list-dark" }],
    widths: [390, 1440],
    seed: (page) => seedFound(page, "dark", "cpl-pathways/search/ironworker/programs"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Program Requirements: the Progress view (S343) ─────────────────────
     The cobi sweep opens the tab with its Supabase reads aborted, so it
     paints the read-failed state. These two seed the view with the tables'
     2026-10-07 shape (the status file is served and read for real), one per
     theme: Sam asked that it be AA, mobile friendly and good in dark mode. */
  "program-requirements-progress": {
    file: "index.html",
    title: "Program Requirements: Progress",
    routes: [{ hash: "program-requirements", name: "progress" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedProgress(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "program-requirements-progress-dark": {
    file: "index.html",
    title: "Program Requirements: Progress, dark",
    routes: [{ hash: "program-requirements", name: "progress-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedProgress(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Program Requirements: the List (2026-11-01, the Catalog Commons' shared List) ──
     Every active program in COCI on one sheet, the Record drawer of a failing row open; one per theme. */
  "program-requirements-list": {
    file: "index.html",
    title: "Program Requirements: List, its line and folded summary, a program's side panel, a Record drawer open",
    routes: [{ hash: "program-requirements/list", name: "list" }],
    widths: [390, 768, 1440],
    seed: (page) => seedPrList(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "program-requirements-list-dark": {
    file: "index.html",
    title: "Program Requirements: List, dark",
    routes: [{ hash: "program-requirements/list", name: "list-dark" }],
    widths: [390, 1440],
    seed: (page) => seedPrList(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Program Requirements: a List filter open (S391 UI pass; Program records' filters, on the List since SkyLoquat, 2026-11-04) ── */
  "program-requirements-filter": {
    file: "index.html",
    title: "Program Requirements: the List, a filter open",
    routes: [{ hash: "program-requirements/list", name: "filter" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedFilterOpen(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "program-requirements-filter-dark": {
    file: "index.html",
    title: "Program Requirements: the List, a filter open, dark",
    routes: [{ hash: "program-requirements/list", name: "filter-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedFilterOpen(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibits-rules": {
    file: "index.html",
    title: "Exhibits: Rules, with Teach a rule",
    routes: [{ hash: "exhibits/rules", name: "rules" }],
    widths: [320, 390, 1024, 1440],
    seed: (page) => seedExhibitsRules(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibits-rules-dark": {
    file: "index.html",
    title: "Exhibits: Rules, with Teach a rule, dark",
    routes: [{ hash: "exhibits/rules", name: "rules-dark" }],
    widths: [390, 1440],
    seed: (page) => seedExhibitsRules(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibits-requests": {
    file: "index.html",
    title: "Exhibits: Requests, the public's asks to prioritize a credential",
    routes: [{ hash: "exhibits/requests", name: "requests" }],
    widths: [320, 390, 1024, 1440],
    seed: (page) => seedExhibitsRequests(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibits-requests-dark": {
    file: "index.html",
    title: "Exhibits: Requests, dark",
    routes: [{ hash: "exhibits/requests", name: "requests-dark" }],
    widths: [390, 1440],
    seed: (page) => seedExhibitsRequests(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibits-cpl-ai": {
    file: "index.html",
    title: "Exhibits: CPL-AI recommendations, a certification's pairs and one report open",
    routes: [{ hash: "exhibits/cpl-ai/ase4", name: "cpl-ai" }],
    widths: [320, 390, 1024, 1440],
    seed: (page) => seedExhibitsCplAi(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibits-cpl-ai-dark": {
    file: "index.html",
    title: "Exhibits: CPL-AI recommendations, dark",
    routes: [{ hash: "exhibits/cpl-ai/ase4", name: "cpl-ai-dark" }],
    widths: [390, 1440],
    seed: (page) => seedExhibitsCplAi(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Program Requirements: the exhibits view (S355) ─────────────────────
     A course's CPL count opened: what is articulated here, the leads. */
  "program-requirements-exhibits": {
    file: "index.html",
    title: "Program Requirements: the exhibits articulated to a course",
    routes: [{ hash: "program-requirements", name: "exhibits" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedExhibits(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "program-requirements-exhibits-dark": {
    file: "index.html",
    title: "Program Requirements: the exhibits view, dark",
    routes: [{ hash: "program-requirements", name: "exhibits-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedExhibits(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Program Requirements: side by side (S355) ─────────────────────────
     A record beside its catalog page, one per theme: the dialog over the
     tab, its bar, the frame's pane and the record with Your reading. */
  "program-requirements-split": {
    file: "index.html",
    title: "Program Requirements: a record side by side with its catalog page",
    routes: [{ hash: "program-requirements", name: "split" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedSplit(page, "light"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "program-requirements-split-dark": {
    file: "index.html",
    title: "Program Requirements: side by side, dark",
    routes: [{ hash: "program-requirements", name: "split-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedSplit(page, "dark"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── The docked Sierra, full screen (S349, Sheet 54 card 1) ─────────────
     Expanded over My College with six seeded turns, one per theme:
     the dialog, the page behind it inert, the sticky box, End and Escape. */
  "sierra-dock-full": {
    file: "index.html",
    title: "Sierra docked, full screen while she answers",
    routes: [{ hash: "college-briefing", name: "dock-full" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedSierraDockFull(page, "light"),
    keyboard: async (page) => sierraDockFullChecks(page),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "sierra-dock-full-dark": {
    file: "index.html",
    title: "Sierra docked, full screen while she answers, dark",
    routes: [{ hash: "college-briefing", name: "dock-full-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedSierraDockFull(page, "dark"),
    keyboard: async (page) => sierraDockFullChecks(page),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── Sierra AI over a COBI tab (S398) ─────────────────────────────────────
     The box CPL_CHAT.open() builds, the CPL Assistant tab's heir, open over
     Sierra Training with six seeded turns, one per theme: the dialog, the page
     behind it inert, the sticky box, End, and Escape closing her into her host. */
  "sierra-cobi-full": {
    file: "index.html",
    title: "Sierra AI over a COBI tab",
    routes: [{ hash: "sierra-training", name: "cobi-full" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedSierraCobiFull(page, "light"),
    keyboard: async (page) => sierraCobiFullChecks(page),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "sierra-cobi-full-dark": {
    file: "index.html",
    title: "Sierra AI over a COBI tab, dark",
    routes: [{ hash: "sierra-training", name: "cobi-full-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedSierraCobiFull(page, "dark"),
    keyboard: async (page) => sierraCobiFullChecks(page),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "my-college-reports-signin": {
    file: "index.html",
    title: "My College: Reported expenditures, the sign-in",
    routes: [{ hash: "college-briefing", name: "reports-signin" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedMyCollegeReports(page, true),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  /* ── MAP Users, signed in (S358 UI pass) ─────────────────────────────────
     The roster lens with one roster open, and the student-contact worklist
     with a proposal editor open, one per theme. */
  "map-users-roster": {
    file: "index.html",
    title: "MAP Users, signed in: the roster",
    routes: [{ hash: "map-users", name: "roster" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedMapUsers(page, "light", "all"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "map-users-roster-dark": {
    file: "index.html",
    title: "MAP Users, signed in: the roster, dark",
    routes: [{ hash: "map-users", name: "roster-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedMapUsers(page, "dark", "all"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "map-users-gaps": {
    file: "index.html",
    title: "MAP Users, signed in: the student-contact worklist",
    routes: [{ hash: "map-users", name: "gaps" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedMapUsers(page, "light", "gaps"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "map-users-gaps-dark": {
    file: "index.html",
    title: "MAP Users, signed in: the student-contact worklist, dark",
    routes: [{ hash: "map-users", name: "gaps-dark" }],
    widths: [390, 768, 1024, 1440],
    seed: (page) => seedMapUsers(page, "dark", "gaps"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibit-adoption-table": {
    file: "index.html",
    title: "Exhibit Adoption, the adoption table",
    routes: [{ hash: "exhibit-adoption", name: "table" }],
    widths: [390, 1440],
    seed: (page) => seedExhibitView(page, "light", "table"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibit-adoption-table-dark": {
    file: "index.html",
    title: "Exhibit Adoption, the adoption table, dark",
    routes: [{ hash: "exhibit-adoption", name: "table-dark" }],
    widths: [390, 1440],
    seed: (page) => seedExhibitView(page, "dark", "table"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibit-adoption-matrix": {
    file: "index.html",
    title: "Exhibit Adoption, the adoption matrix",
    routes: [{ hash: "exhibit-adoption", name: "matrix" }],
    widths: [390, 1440],
    seed: (page) => seedExhibitView(page, "light", "matrix"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  "exhibit-adoption-matrix-dark": {
    file: "index.html",
    title: "Exhibit Adoption, the adoption matrix, dark",
    routes: [{ hash: "exhibit-adoption", name: "matrix-dark" }],
    widths: [390, 1440],
    seed: (page) => seedExhibitView(page, "dark", "matrix"),
    mayHideBelow: [".cpl-sidebar", ".cpl-sidebar *", ".cpl-tab-pane", ".cpl-tab-pane *"],
  },
  },
};
/* Every target that opens COBI opens its front, so what the front leaves out on a narrow window is named once, for all. So is the greeting's window: it
   opens by itself 650 ms after the page does, and once closed it stays in the page, hidden, so a busy machine had it at one width and not at the next. The
   first-light targets measure the greeting, and keep it. */
Object.entries(module.exports.targets).forEach(([key, t]) => {
  if (t.file !== "index.html") return;
  const also = (t.query === "?front=old" ? [] : FRONT_HIDES).concat(/^first-light/.test(key) ? [] : [".cplfl-overlay", ".cplfl-overlay *"]);
  t.mayHideBelow = [...new Set(also.concat(t.mayHideBelow || []))];
});
