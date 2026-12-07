// node stills.cjs out_dir t1 t2 ...   (1920x1080 stills of film.html at those seconds)
const { chromium } = require('playwright'); const path = require('path');
(async () => { const [out, ...ts] = process.argv.slice(2); const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto('file://' + path.resolve('film.html') + '?render'); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(1500);
  for (const t of ts) { await p.evaluate(v => window.__film.seek(v), parseFloat(t)); await p.screenshot({ path: `${out}/s_${String(t).padStart(6, '0')}.jpg`, quality: 80 }); }
  await b.close(); })();
