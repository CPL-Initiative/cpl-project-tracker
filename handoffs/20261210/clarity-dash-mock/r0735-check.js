const { chromium } = require('/usr/local/lib/pnpm/5/node_modules/playwright-core');
const OUT = '/workspace/commons-clarity/dash-mock/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + OUT + 'dash-tables-mock.html');
  await pg.waitForSelector('[data-grip]', { timeout: 30000 });
  await pg.waitForTimeout(1000);

  const lum = c => {
    const m = c.match(/[\d.]+/g).map(Number);
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
  };
  const rgbHex = c => {
    const m = c.match(/[\d.]+/g).map(Number);
    return '#' + m.slice(0, 3).map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  };
  const bgOf = el => {
    let x = el;
    while (x) {
      const c = getComputedStyle(x).backgroundColor;
      if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c;
      x = x.parentElement;
    }
    return 'rgb(255,255,255)';
  };
  const ratio = (a, b) => {
    const x = lum(a), y = lum(b);
    return +(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2));
  };

  // KPI cards screenshot
  await pg.evaluate(() => scrollTo(0, 0));
  await pg.waitForTimeout(200);
  const band = await pg.$('text=CPL students and units');
  const bandBox = await band.evaluateHandle(e => {
    let x = e;
    for (let i = 0; i < 8; i++) { if (x.parentElement && x.parentElement.innerText.includes('Applied units')) return x.parentElement; x = x.parentElement; }
    return e.parentElement;
  });
  // crop from band through the three tiles + notes, not the whole page
  const section = await pg.evaluate(() => {
    const t = [...document.querySelectorAll('*')].find(e => e.childElementCount === 0 && e.textContent.trim() === 'CPL students and units');
    let x = t;
    while (x && !x.innerText.includes('Apprentice')) x = x.parentElement;
    // climb to the section containing band, tiles, and footnotes
    while (x && x.parentElement && x.innerText.length < 800) x = x.parentElement;
    const r = x.getBoundingClientRect();
    const sy = scrollY;
    return { x: 0, y: r.top + sy, w: 1440, h: Math.min(r.height + 24, 900) };
  });
  await pg.screenshot({ path: OUT + 'r0735-cards-1440.png', clip: { x: 0, y: section.y, width: 1440, height: Math.max(section.h, 560) }, fullPage: true });

  // Table 1 with footnotes
  const t1 = await pg.$('#t1');
  await t1.scrollIntoViewIfNeeded();
  await pg.waitForTimeout(300);
  const t1clip = await pg.evaluate(() => {
    const el = document.querySelector('#t1');
    const r = el.getBoundingClientRect();
    return { y: r.top + scrollY, h: Math.min(r.height, 1100) };
  });
  await pg.screenshot({ path: OUT + 'r0736-footnotes-1440.png', clip: { x: 0, y: t1clip.y, width: 1440, height: Math.min(t1clip.h, 1000) }, fullPage: true });

  const info = await pg.evaluate(() => {
    const out = { tones: {}, notes: [], links: [], table1DeltaColor: null, aboutDiff: [], sw: [document.documentElement.scrollWidth, document.documentElement.clientWidth] };
    const lum = c => { const m = c.match(/[\d.]+/g).map(Number); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    const bgOf = el => { let x = el; while (x) { const c = getComputedStyle(x).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; x = x.parentElement; } return 'rgb(255,255,255)'; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return +(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2)); };
    const hex = c => { const m = c.match(/[\d.]+/g).map(n => Math.round(+n)); return '#' + m.slice(0, 3).map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase(); };

    document.querySelectorAll('*').forEach(el => {
      if (el.children.length) return;
      const c = getComputedStyle(el).color;
      if (/^rgb\((9, 90, 38|156, 18, 25)\)$/.test(c)) {
        const bg = bgOf(el);
        const k = hex(c) + ' on ' + hex(bg);
        out.tones[k] = out.tones[k] || { n: 0, ratio: ratio(c, bg), sample: el.textContent.slice(0, 40) };
        out.tones[k].n++;
      }
    });

    // footnote-like 12px text
    document.querySelectorAll('#t1 *, #about *, #t5 *').forEach(el => {
      if (el.children.length > 2) return;
      const s = getComputedStyle(el);
      if (parseFloat(s.fontSize) === 12) {
        const bg = bgOf(el);
        out.notes.push({ text: el.textContent.slice(0, 50), size: s.fontSize, color: hex(s.color), bg: hex(bg), ratio: ratio(s.color, bg), deco: s.textDecorationLine, tag: el.tagName });
      }
    });

    // Table 1 delta cell color (first data row, a change cell)
    const t1 = document.querySelector('#t1 table');
    if (t1) {
      const cell = t1.querySelector('tbody tr td:nth-child(3)');
      if (cell) out.table1DeltaColor = { text: cell.innerText, color: hex(getComputedStyle(cell).color), size: getComputedStyle(cell).fontSize };
    }

    // About comparison difference cells
    const aboutTables = document.querySelectorAll('#about table');
    if (aboutTables[0]) {
      [...aboutTables[0].querySelectorAll('tbody tr')].slice(0, 6).forEach(tr => {
        const d = tr.cells[3];
        if (!d) return;
        out.aboutDiff.push({ text: d.innerText, color: hex(getComputedStyle(d).color) });
      });
    }

    const btn = document.querySelector('#t1 button');
    if (btn) out.links.push({ text: btn.textContent, color: hex(getComputedStyle(btn).color), size: getComputedStyle(btn).fontSize });
    return out;
  });

  console.log(JSON.stringify({ errs, tones: info.tones, table1DeltaColor: info.table1DeltaColor, aboutDiff: info.aboutDiff, links: info.links, sw: info.sw, noteCount: info.notes.length, noteRatios: [...new Set(info.notes.map(n => n.color + ' ' + n.ratio + ' ' + n.size))], minNoteRatio: Math.min(...info.notes.map(n => n.ratio)) }, null, 1));
  await b.close();
})();
