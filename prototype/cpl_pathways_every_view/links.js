// Every clickable word on the mock: its blue against its ground and against the words beside it.
const { chromium } = require("playwright"); const path = require("path");
(async () => { const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); const seen = {};
  for (const scheme of ["light", "dark"]) { const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, colorScheme: scheme });
    await p.goto("file://" + path.join(__dirname, "publish/index.html")); await p.waitForTimeout(500);
    for (const kind of ["student", "college"]) for (const at of ["front", "guide", "search", "college", "pathway", "course", "act", "end", "other"]) {
      if (kind === "college") { const c = await p.$("#v-college"); if (c) await c.click(); } else { const c = await p.$("#v-student"); if (c) await c.click(); }
      const t = await p.$("#tour [data-go=" + at + "]"); if (t) await t.click(); await p.waitForTimeout(60);
      const rows = await p.evaluate(() => {
        const L = (c) => { const m = (c.match(/[\d.]+/g) || []).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
        const R = (a, c) => { const x = L(a), y = L(c); return ((Math.max(x, y) + .05) / (Math.min(x, y) + .05)).toFixed(2); };
        const ground = (e) => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/, 0\)$|transparent/.test(c)) return c; } return "rgb(255,255,255)"; };
        return [...document.querySelectorAll("a,button")].filter((e) => e.offsetWidth && e.innerText.trim() && !e.closest(".mast")).map((e) => { const cs = getComputedStyle(e), par = e.parentElement;
          const own = [...par.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim().length > 2).map((n) => n.textContent.trim()).join(" ");
          return [cs.color, ground(e), R(cs.color, ground(e)), own ? getComputedStyle(par).color : "", own ? R(cs.color, getComputedStyle(par).color) : "", e.innerText.trim().slice(0, 28), cs.textDecorationLine]; }); });
      rows.forEach((r) => { const k = scheme + "|" + r.slice(0, 5).join("|") + "|" + r[6]; (seen[k] = seen[k] || new Set()).add(at + ":" + r[5]); }); } }
  Object.entries(seen).forEach(([k, v]) => console.log(k, "::", v.size, [...v].slice(0, 2).join(" · "))); await b.close(); })();
