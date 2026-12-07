// node render.cjs FIRST LAST : captures frames FIRST..LAST of film.html (30 per second) into .frames/. render.sh runs four at once.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => { const [a, z] = process.argv.slice(2).map(Number); fs.mkdirSync('.frames', { recursive: true });
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--force-color-profile=srgb'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }); p.on('pageerror', e => { console.error('PAGEERROR', e.message); process.exit(1); });
  await p.goto('file://' + path.resolve('film.html') + '?render'); await p.evaluate(() => document.fonts.ready.then(() => 1));
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0)))); await p.waitForTimeout(800);
  for (let f = a; f <= z; f++) { await p.evaluate(v => window.__film.seek(v), f / 30); await p.screenshot({ path: `.frames/f${String(f).padStart(5, '0')}.jpg`, quality: 93 }); }
  await b.close(); })();
