const { chromium } = require('/workspace/pathways-mock-handoff/work/pw/node_modules/playwright-core');
const path = require('path');
const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const URL0 = 'file://' + path.resolve('/workspace/commons-clarity/dash-mock/dash-tables-mock.html');
const OUT = '/workspace/commons-clarity/dash-mock';
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const errs = [];
  for (const [name, w, h] of [['pc', 1440, 900], ['phone', 390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(name + ' pageerror ' + e.message.slice(0, 300)));
    pg.on('console', m => { if (m.type() === 'error') errs.push(name + ' console ' + m.text().slice(0, 300)); });
    await pg.goto(URL0);
    await pg.waitForFunction(() => /Table 1/.test(document.body.innerText), { timeout: 30000 });
    await pg.evaluate(() => document.fonts && document.fonts.ready);
    await pg.waitForTimeout(600);
    const m = await pg.evaluate(() => {
      const doc = document.documentElement;
      const tables = [...document.querySelectorAll('table')].map((t, i) => {
        const wrap = t.parentElement;
        const ths = [...t.querySelectorAll('thead th')].map(th => ({ t: th.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(th.getBoundingClientRect().height) }));
        const lastRow = t.querySelector('tbody tr:last-child');
        const lastCell = lastRow && lastRow.lastElementChild;
        const clipped = [...t.querySelectorAll('td')].filter(td => td.scrollWidth > td.clientWidth + 1).length;
        return { i, wrapClient: wrap.clientWidth, wrapScroll: wrap.scrollWidth, inner: wrap.scrollWidth > wrap.clientWidth + 1, clippedCells: clipped, maxHeadH: Math.max(...ths.map(x => x.h)) };
      });
      const svgs = [...document.querySelectorAll('svg[role=img]')].map(s => ({ w: s.getBoundingClientRect().width, parent: s.parentElement.clientWidth }));
      return { pageOverflow: doc.scrollWidth > window.innerWidth + 1, scrollW: doc.scrollWidth, tables, svgs: svgs.filter(s => s.w > 120) };
    });
    console.log(name, JSON.stringify(m));
    const top = async (sel, file, extra) => {
      const el = await pg.$(sel);
      await el.scrollIntoViewIfNeeded();
      await el.screenshot({ path: `${OUT}/${file}` });
    };
    if (name === 'pc') {
      await pg.screenshot({ path: `${OUT}/mid-top-tiles-1440.png`, clip: { x: 0, y: 0, width: 1440, height: 560 } });
      await top('#top', 'mid-top-and-trend-1440.png');
      await top('#t4', 'mid-table-4-1440.png');
      await top('#t8', 'mid-table-8-1440.png');
      await top('#t2', 'mid-table-2-1440.png');
    } else {
      await pg.screenshot({ path: `${OUT}/mid-phone-top-390.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
      await top('#top', 'mid-phone-top-trend-390.png');
      await top('#t4', 'mid-phone-table-4-390.png');
      // scroll table 4 sideways to prove frozen col
      const wrap = await pg.$('#t4 table');
      await wrap.evaluate(t => { t.parentElement.scrollLeft = 300; });
      await pg.waitForTimeout(200);
      await top('#t4', 'mid-phone-table-4-scrolled-390.png');
    }
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errs));
  await browser.close();
})();
