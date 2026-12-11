const { chromium } = require('/workspace/commons-clarity/factsheet-draft/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, colorScheme: 'dark' });
  await p.goto('http://127.0.0.1:8781/nodefault-after.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  console.log(JSON.stringify(await p.evaluate(() => {
    const btn = document.getElementById('caNoDefaultChip');
    const td = document.querySelector('.ca-default-credit-cell[data-dc="not"]');
    return { btnColor: getComputedStyle(btn).color, btnBorder: getComputedStyle(btn).borderColor, cardBg: getComputedStyle(btn.parentElement.parentElement).backgroundColor, bodyBg: getComputedStyle(document.body).backgroundColor, notColor: getComputedStyle(td).color };
  })));
  const card = await p.$('#caNoDefaultChip');
  await card.scrollIntoViewIfNeeded();
  await p.screenshot({ path: '/workspace/commons-clarity/dash-mock/nodefault-after-dark-1440.jpg', fullPage: true, type: 'jpeg', quality: 80 });
  await b.close();
})();
