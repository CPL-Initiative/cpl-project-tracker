const { chromium } = require('/usr/local/lib/pnpm/5/node_modules/playwright-core');
const OUT = '/workspace/commons-clarity/dash-mock/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage(); const errs=[]; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + OUT + 'dash-tables-mock.html'); await pg.waitForSelector('[data-grip]', { timeout: 30000 }); await pg.waitForTimeout(1200);
  const about = await pg.$('#about'); await about.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
  const bb = await about.boundingBox(); const sy = await pg.evaluate(()=>scrollY);
  await pg.screenshot({ path: OUT + 'r0724-about-top-1440.png', clip: { x: 0, y: bb.y+sy, width: 1440, height: 900 }, fullPage: true });
  const t1 = await pg.$('#t1'); await t1.scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
  await t1.screenshot({ path: OUT + 'r0724-table-1-1440.png' });
  // colored delta elements
  const cols = await pg.evaluate(() => {
    const out = {}; 
    const lum = c => { const m=c.match(/\d+/g).map(Number); const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]); };
    const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; el = el.parentElement; } return 'rgb(255,255,255)'; };
    document.querySelectorAll('*').forEach(el => { if (el.children.length) return; const c = getComputedStyle(el).color; if (!/^rgb\((9, 90, 38|156, 18, 25)\)$/.test(c)) return;
      const bg = bgOf(el); const a=lum(c), bl=lum(bg); const r=(Math.max(a,bl)+.05)/(Math.min(a,bl)+.05);
      const k=c+' on '+bg; out[k]=out[k]||{n:0,ratio:+r.toFixed(2)}; out[k].n++; });
    return out; });
  const k0 = await pg.$('#kpi, section'); 
  console.log(JSON.stringify({errs, cols, sw: await pg.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth])}, null, 1));
  // KPI cards crop
  await pg.evaluate(()=>scrollTo(0,0)); await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + 'r0724-kpi-cards-1440.png', clip: { x: 0, y: 150, width: 1440, height: 460 } });
  // duplicate check card
  const h = await pg.evaluateHandle(() => [...document.querySelectorAll('*')].find(e => e.children.length===0 && e.textContent.trim()==='Duplicate check'));
  const card = await h.evaluateHandle(e => { let x=e; for (let i=0;i<8;i++){ if (x.getBoundingClientRect().height>300) return x; x=x.parentElement;} return x; });
  await card.asElement().scrollIntoViewIfNeeded(); await pg.waitForTimeout(300);
  await card.asElement().screenshot({ path: OUT + 'r0724-duplicate-check-1440.png' });
  await b.close();
})();
