const { chromium } = require('/workspace/commons-clarity/factsheet-draft/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const [w, mode, out] of [[1440,'', 'nodefault-after-1440.jpg'],[1440,'filter','nodefault-after-filtered-1440.jpg'],[390,'','nodefault-after-390.jpg'],[390,'scroll','nodefault-after-390-scrolled.jpg'],[390,'filter','nodefault-after-filtered-390.jpg']]) {
    const p = await b.newPage({ viewport: { width: w, height: 1000 } });
    await p.goto('http://127.0.0.1:8781/nodefault-after.html', { waitUntil: 'networkidle' });
    await p.waitForTimeout(700);
    if (mode === 'filter') { await p.click('#caNoDefaultChip'); await p.waitForTimeout(300); }
    if (mode === 'scroll') {
      await p.evaluate(() => {
        const th = document.querySelector('th[data-sort="default_credit"]');
        const box = th.closest('div[role="region"]');
        box.scrollLeft = th.offsetLeft - 120;
      });
      await p.waitForTimeout(300);
    }
    const info = await p.evaluate(() => {
      const th = document.querySelector('th[data-sort="default_credit"]');
      const btn = document.getElementById('caNoDefaultChip');
      const box = th.closest('div[role="region"]');
      return { thW: Math.round(th.getBoundingClientRect().width), grips: document.querySelectorAll('.ca-col-grip').length,
        rows: document.querySelectorAll('#collegeTableBody tr').length, pressed: btn.getAttribute('aria-pressed'),
        btnBg: getComputedStyle(btn).backgroundColor, btnBorder: getComputedStyle(btn).borderColor,
        scrollLeft: box.scrollLeft, overflowX: getComputedStyle(box).overflowX, pageScrollY: window.scrollY,
        totals: document.getElementById('collegeTotalsRow').textContent.replace(/\s+/g,' ').trim().slice(0,160) };
    });
    console.log(out, JSON.stringify(info));
    await p.screenshot({ path: '/workspace/commons-clarity/dash-mock/' + out, fullPage: true, type: 'jpeg', quality: 82 });
    await p.close();
  }
  await b.close();
})();
