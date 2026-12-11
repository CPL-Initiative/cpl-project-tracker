const { chromium } = require('/workspace/commons-clarity/factsheet-draft/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.goto('http://127.0.0.1:8781/nodefault-after.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  console.log(JSON.stringify(await p.evaluate(() => {
    const th = document.querySelector('th[data-sort="default_credit"]');
    const cs = getComputedStyle(th);
    const r = th.getBoundingClientRect();
    const g = th.querySelector('.ca-col-grip').getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(th);
    const tr = range.getBoundingClientRect();
    return { thLeft: r.left, thRight: r.right, thW: r.width, gripLeft: g.left, textLeft: tr.left, textRight: tr.right, textW: tr.width,
      overflow: cs.overflow, ws: cs.whiteSpace, fs: cs.fontSize, pad: cs.padding, text: th.textContent.replace(/\s+/g,' ') };
  })));
  await b.close();
})();
