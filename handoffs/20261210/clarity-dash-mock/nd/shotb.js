const { chromium } = require('/workspace/commons-clarity/factsheet-draft/node_modules/playwright');
(async () => {
  const [file, out, w, mode] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: +w, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('http://127.0.0.1:8782/' + file, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  if (mode === 'filter') {
    await p.click('#caNoDefaultChip');
    await p.waitForTimeout(400);
  }
  const info = await p.evaluate(() => {
    const rows = document.querySelectorAll('#collegeTableBody tr').length;
    const chips = document.querySelectorAll('#collegeTableBody .ca-no-default-credit').length;
    const ths = Array.from(document.querySelectorAll('table thead th')).map(t => t.textContent.replace(/\s+/g, ' ').trim());
    const btn = document.getElementById('caNoDefaultChip');
    const col = Array.from(document.querySelectorAll('#collegeTableBody tr')).map(tr => {
      const c = tr.querySelector('.ca-default-credit-cell');
      return c ? c.textContent.trim() : null;
    }).filter(x => x !== null);
    const counts = {};
    col.forEach(x => counts[x] = (counts[x] || 0) + 1);
    return { rows, inlineChips: chips, ths, btn: btn ? btn.textContent.replace(/\s+/g, ' ').trim() + ' pressed=' + btn.getAttribute('aria-pressed') : null, colCounts: counts, scrollY: window.scrollY };
  });
  console.log(JSON.stringify(info));
  console.log('errors', errs);
  await p.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 82 });
  await b.close();
})();
