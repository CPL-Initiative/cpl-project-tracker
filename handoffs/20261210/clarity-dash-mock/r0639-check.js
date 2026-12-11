const { chromium } = require('/usr/local/lib/pnpm/5/node_modules/playwright-core');
const OUT = '/workspace/commons-clarity/dash-mock/';
const URL0 = 'file:///workspace/commons-clarity/dash-mock/dash-tables-mock.html';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const res = {};
  // ---------- PC 1440
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL0); await pg.waitForSelector('[data-grip]', { timeout: 30000 }); await pg.waitForTimeout(1200);
    res.pc = await pg.evaluate(() => {
      const tabs = [...document.querySelectorAll('table')];
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, tables: tabs.length,
        gripsPerTable: tabs.map(t => [t.querySelectorAll('thead tr:last-child th').length - 1, t.querySelectorAll('[data-grip]').length]),
        headerWrap: tabs.map(t => Math.max(...[...t.querySelectorAll('thead tr:last-child th')].map(x => Math.round(x.getBoundingClientRect().height)))) };
    });
    // screenshots
    const shot = async (sel, name) => { const el = await pg.$(sel); await el.scrollIntoViewIfNeeded(); await pg.waitForTimeout(250); await el.screenshot({ path: OUT + name }); };
    await shot('#t1', 'r0639-table-1-1440.png');
    await shot('#about', 'r0639-about-these-numbers-1440.png');
    // mid-resize on Table 8
    const t8 = await pg.$('#t8'); await t8.scrollIntoViewIfNeeded(); await pg.waitForTimeout(250);
    const grips = await t8.$$('[data-grip]');
    const g = grips[6]; const bx = await g.boundingBox();
    await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pg.mouse.down();
    await pg.mouse.move(bx.x + bx.width / 2 + 70, bx.y + bx.height / 2, { steps: 8 });
    await t8.screenshot({ path: OUT + 'r0639-table-8-mid-resize-1440.png' });
    await pg.mouse.up();
    // page jump check on tab change
    const t2 = await pg.$('#t2'); await t2.scrollIntoViewIfNeeded(); await pg.waitForTimeout(200);
    const y0 = await pg.evaluate(() => scrollY);
    await pg.click('#t2 [role=tab]:nth-child(2)'); await pg.waitForTimeout(500);
    const y1 = await pg.evaluate(() => scrollY);
    const grips2 = await pg.evaluate(() => { const t = document.querySelector('#t2 table'); return [t.querySelectorAll('thead tr:last-child th').length - 1, t.querySelectorAll('[data-grip]').length]; });
    res.tabJump = { y0, y1, grips2 };
    res.pcErrs = errs;
    await ctx.close();
  }
  // ---------- phone 390 with touch
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL0); await pg.waitForSelector('[data-grip]', { timeout: 30000 }); await pg.waitForTimeout(1200);
    res.phone = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    const t1 = await pg.$('#t1'); await t1.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
    await t1.screenshot({ path: OUT + 'r0639-phone-table-1-390.png' });
    // touch resize of column 2 in table 1 via CDP
    const cdp = await ctx.newCDPSession(pg);
    const grips = await (await pg.$('#t1')).$$('[data-grip]');
    await grips[2].scrollIntoViewIfNeeded();
    const bx = await grips[2].boundingBox();
    const w = async () => pg.evaluate(() => [...document.querySelectorAll('#t1 table thead tr:last-child th')].map(x => Math.round(x.getBoundingClientRect().width)));
    const w0 = await w(); const y0 = await pg.evaluate(() => scrollY);
    const x = bx.x + bx.width - 4, y = bx.y + bx.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + i * 10, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await pg.waitForTimeout(300);
    const w1 = await w(); const y1 = await pg.evaluate(() => scrollY);
    res.touch = { before: w0, after: w1, scrollY: [y0, y1] };
    // frozen first column: scroll table container and check first col stays
    const fc = await pg.evaluate(() => { const c = document.querySelector('#t1 table').parentElement; c.scrollLeft = 120; const th = document.querySelector('#t1 table tbody tr td'); return { sl: c.scrollLeft, left: Math.round(th.getBoundingClientRect().left), cleft: Math.round(c.getBoundingClientRect().left) }; });
    res.frozen = fc;
    await (await pg.$('#t1')).screenshot({ path: OUT + 'r0639-phone-table-1-scrolled-390.png' });
    res.phoneErrs = errs;
    await ctx.close();
  }
  console.log(JSON.stringify(res, null, 1));
  await b.close();
})();
