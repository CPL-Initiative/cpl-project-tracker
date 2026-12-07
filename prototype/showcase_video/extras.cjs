// node extras.cjs : the title frame (thumbnail), the COBI graphic and the QR closing frame, as PNGs in out/
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async q => { const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }); await p.goto('file://' + path.resolve('film.html') + '?render' + q); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(1200); return p; };
  let p = await open(''); const sc = await p.evaluate(() => window.__film.scenes);
  await p.evaluate(() => window.__film.thumb()); await p.screenshot({ path: 'out/20261207_MAP_Tech_Showcase_Title_Frame.png' });
  p = await open('&nocap'); const cobi = sc.find(s => s[0] === 'cobi');
  await p.evaluate(t => window.__film.seek(t), cobi[2] - 0.6); await p.screenshot({ path: 'out/20261207_COBI_Data_to_Action.png' });
  await p.evaluate(t => window.__film.seek(t), sc[sc.length - 1][2] - 0.2); await p.screenshot({ path: 'out/20261207_MAP_Tech_Showcase_QR_Closing_Frame.png' });
  await b.close(); })();
