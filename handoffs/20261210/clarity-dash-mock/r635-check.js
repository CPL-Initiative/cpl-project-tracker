const { chromium } = require('/usr/local/lib/pnpm/5/node_modules/playwright-core');
const path = require('path');
const CHROME = '/usr/bin/google-chrome';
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
      const tables = [...document.querySelectorAll('table')].map((t) => {
        const wrap = t.parentElement;
        const clipped = [...t.querySelectorAll('td,th')].filter(td => td.scrollWidth > td.clientWidth + 1).length;
        return { wrapClient: wrap.clientWidth, wrapScroll: wrap.scrollWidth, inner: wrap.scrollWidth > wrap.clientWidth + 1, clipped };
      });
      return { pageOverflow: doc.scrollWidth > window.innerWidth + 1, scrollW: doc.scrollWidth, tables };
    });
    console.log(name, JSON.stringify(m));
    const shot = async (sel, file) => {
      const el = await pg.$(sel);
      await el.scrollIntoViewIfNeeded();
      await pg.waitForTimeout(150);
      await el.screenshot({ path: `${OUT}/${file}` });
    };
    if (name === 'pc') {
      await shot('#top', 'r635-top-tiles-trend-1440.png');
      await shot('#t3', 'r635-table-3-1440.png');
      await shot('#t6', 'r635-table-6-1440.png');
      await shot('#t8', 'r635-table-8-1440.png');
    } else {
      await shot('#t3', 'r635-phone-table-3-390.png');
      await shot('#t8', 'r635-phone-table-8-390.png');
    }
    await ctx.close();
  }
  console.log('errors', JSON.stringify(errs));
  await browser.close();
})();
