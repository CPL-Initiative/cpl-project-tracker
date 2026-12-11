const { chromium } = require('/usr/local/lib/pnpm/5/node_modules/playwright-core');
const OUT = '/workspace/commons-clarity/dash-mock/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage(); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + OUT + 'dash-tables-mock.html'); await pg.waitForSelector('[data-grip]', { timeout: 30000 }); await pg.waitForTimeout(1200);
  const about = await pg.$('#about'); await about.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
  const bb = await about.boundingBox();
  await pg.screenshot({ path: OUT + 'r0709-about-top-1440.png', clip: { x: 0, y: Math.max(0, bb.y + await pg.evaluate(()=>scrollY)), width: 1440, height: 900 }, fullPage: true });
  const t5 = await pg.$('#t5'); await t5.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
  await t5.screenshot({ path: OUT + 'r0709-table-5-1440.png' });
  console.log(JSON.stringify({errs, sw: await pg.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]), t5rows: await pg.evaluate(()=>[...document.querySelectorAll('#t5 tbody tr')].map(r=>r.cells[0].innerText))}));
  await b.close();
})();
