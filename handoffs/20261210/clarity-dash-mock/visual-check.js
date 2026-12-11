const { chromium } = require('/workspace/pathways-mock-handoff/work/pw/node_modules/playwright-core');
const path = require('path');
const fs = require('fs');

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const URL0 = 'file://' + path.resolve('/workspace/commons-clarity/dash-mock/dash-tables-mock.html');
const OUT = '/workspace/commons-clarity/dash-mock';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

async function waitReady(pg) {
  await pg.waitForFunction(() => /Table 1/.test(document.body.innerText), { timeout: 30000 });
  // wait for fonts
  await pg.evaluate(() => document.fonts && document.fonts.ready);
  await pg.waitForTimeout(400);
}

function attach(pg, bag) {
  pg.on('pageerror', e => bag.push('pageerror ' + e.message.slice(0, 400)));
  pg.on('console', m => {
    if (m.type() === 'error') bag.push('console ' + m.text().slice(0, 400));
  });
}

async function metrics(pg) {
  return pg.evaluate(() => {
    const doc = document.documentElement;
    const pageOverflow = doc.scrollWidth > window.innerWidth + 1;
    const tables = [...document.querySelectorAll('table')].map((t, i) => {
      const wrap = t.parentElement;
      const wr = wrap.getBoundingClientRect();
      const ths = [...t.querySelectorAll('thead th')].map(th => {
        const r = th.getBoundingClientRect();
        const cs = getComputedStyle(th);
        return {
          text: (th.innerText || '').replace(/\s+/g, ' ').trim(),
          w: Math.round(r.width),
          h: Math.round(r.height),
          wrap: cs.whiteSpace,
          lines: Math.round(r.height / parseFloat(cs.lineHeight || '18')),
          left: th.style.position || cs.position,
        };
      });
      const firstTh = t.querySelector('thead tr:last-child th');
      const firstTd = t.querySelector('tbody td');
      const wrapOverflow = wrap.scrollWidth > wrap.clientWidth + 1;
      return {
        i,
        wrapW: Math.round(wr.width),
        wrapH: Math.round(wr.height),
        tableW: t.scrollWidth,
        wrapScrollW: wrap.scrollWidth,
        wrapClientW: wrap.clientWidth,
        innerScroll: wrapOverflow,
        firstThLeft: firstTh && getComputedStyle(firstTh).position,
        firstTdLeft: firstTd && getComputedStyle(firstTd).position,
        firstTdBg: firstTd && getComputedStyle(firstTd).backgroundColor,
        headerH: Math.round(t.querySelector('thead').getBoundingClientRect().height),
        headers: ths.slice(0, 16),
        wrapOverflowX: getComputedStyle(wrap).overflowX,
      };
    });
    const cards = [...document.querySelectorAll('div')].filter(d => /^Table \d/.test((d.innerText || '').split('\n')[0] || '')).slice(0, 0);
    const tableTitles = [...document.querySelectorAll('div')].map(d => (d.childNodes[0] && d.childNodes[0].textContent) || '').filter(s => /^Table \d/.test(s));
    // tighter: look for "Table N ·"
    const headings = [...document.querySelectorAll('div')].map(el => {
      const t = (el.innerText || '').trim();
      if (/^Table \d+ ·/.test(t) && t.length < 80) return { t, top: Math.round(el.getBoundingClientRect().top + window.scrollY) };
      return null;
    }).filter(Boolean);
    // unique by text
    const seen = new Set();
    const heads = [];
    for (const h of headings) {
      if (seen.has(h.t)) continue;
      seen.add(h.t);
      heads.push(h);
    }
    const styles = {
      title: (() => { const h = document.querySelector('h1'); const cs = getComputedStyle(h); return { size: cs.fontSize, family: cs.fontFamily, w: cs.fontWeight, text: h.innerText }; })(),
      body: (() => { const p = document.querySelector('p'); const cs = getComputedStyle(p); return { size: cs.fontSize, family: cs.fontFamily }; })(),
    };
    // blue non-clickable?
    const blues = [...document.querySelectorAll('*')].filter(el => {
      const cs = getComputedStyle(el);
      if (el.children.length) return false;
      const c = cs.color;
      if (!c.startsWith('rgb')) return false;
      const [r,g,b] = c.match(/\d+/g).map(Number);
      // cobalt-ish
      return b > 140 && r < 80 && g < 120 && (el.innerText || '').trim().length > 0;
    }).slice(0, 40).map(el => ({ tag: el.tagName, text: el.innerText.trim().slice(0, 40), dec: getComputedStyle(el).textDecorationLine, cursor: getComputedStyle(el).cursor, click: !!(el.closest('button,a,[role=tab],[role=button]')) }));
    return {
      innerW: window.innerWidth,
      scrollW: doc.scrollWidth,
      scrollH: doc.scrollHeight,
      pageOverflow,
      tableCount: tables.length,
      tables,
      heads,
      styles,
      blues,
    };
  });
}

async function shotClip(pg, file, selFn, pad = 8) {
  const box = await pg.evaluate(selFn);
  if (!box) {
    console.log('NOBOX', file);
    return null;
  }
  const clip = {
    x: Math.max(0, Math.floor(box.x - pad)),
    y: Math.max(0, Math.floor(box.y - pad)),
    width: Math.min(box.w + pad * 2, 1440),
    height: Math.min(box.h + pad * 2, 4000),
  };
  // Playwright clip is viewport-relative; if y is large we need to scroll
  return clip;
}

async function elementShot(pg, file, predicate) {
  const handle = await pg.evaluateHandle(predicate);
  const el = handle.asElement();
  if (!el) { console.log('NOEL', file); return; }
  await el.screenshot({ path: file });
  console.log('SHOT', file);
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, args: ['--disable-blink-features=AutomationControlled'] });
  const errors = [];

  // ---- PC 1440 ----
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, userAgent: UA });
  const pg = await ctx.newPage();
  attach(pg, errors);
  await pg.goto(URL0, { waitUntil: 'domcontentloaded' });
  await waitReady(pg);
  const m1440 = await metrics(pg);
  fs.writeFileSync(OUT + '/metrics-1440.json', JSON.stringify({ errors, m: m1440 }, null, 2));
  console.log('PC overflow', m1440.pageOverflow, 'scrollW', m1440.scrollW, 'inner', m1440.innerW, 'tables', m1440.tableCount, 'scrollH', m1440.scrollH);
  console.log('heads', m1440.heads);
  console.log('title', m1440.styles);
  console.log('errors', errors);

  // full page is very tall; take top + tables 1-2 region
  await pg.screenshot({ path: OUT + '/pc-top-t1-t2.png', clip: { x: 0, y: 0, width: 1440, height: 900 }, fullPage: false });
  console.log('SHOT pc-top-t1-t2.png');

  // If table 1+2 don't fit in 900, take a taller stitched region via fullPage crop
  // Compute bounding box of title through end of table 2 card (including notes)
  const t1t2 = await pg.evaluate(() => {
    const cards = [...document.querySelectorAll('div')].filter(el => {
      const first = (el.innerText || '').split('\n')[0] || '';
      return /^Table [12] ·/.test(first);
    });
    // pick the outermost? actually the Card root starts with that line in a child.
    // Find elements whose first text line is the card title and that contain a table.
    const wanted = [...document.querySelectorAll('div')].filter(el => {
      if (!el.querySelector('table')) return false;
      const t = (el.innerText || '').trim();
      return t.startsWith('Table 1 ·') || t.startsWith('Table 2 ·');
    });
    if (!wanted.length) return null;
    const r0 = wanted[0].getBoundingClientRect();
    const r1 = wanted[wanted.length - 1].getBoundingClientRect();
    const title = document.querySelector('h1').getBoundingClientRect();
    const y = window.scrollY + title.top;
    const bottom = window.scrollY + r1.bottom;
    return { y, bottom, h: bottom - y, topTitle: title.top };
  });
  console.log('t1t2 box', t1t2);
  // Screenshot from top through table 2. If taller than viewport, scroll and stitch simply by full-page then crop is heavy.
  // Use a temporary viewport height.
  if (t1t2 && t1t2.h > 0) {
    const h = Math.min(Math.ceil(t1t2.h + 24), 5000);
    // playwright clip must be in viewport; resize viewport temporarily
    await pg.setViewportSize({ width: 1440, height: Math.max(900, h) });
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: OUT + '/pc-top-tables-1-2-full.png', clip: { x: 0, y: Math.max(0, Math.floor(t1t2.topTitle - 8)), width: 1440, height: Math.min(h, 8000) } });
    console.log('SHOT pc-top-tables-1-2-full.png h=', h);
    await pg.setViewportSize({ width: 1440, height: 900 });
  }

  // Table 8 + caveat: scroll into view
  await pg.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 8 ·') && e.querySelector('table'));
    if (el) el.scrollIntoView({ block: 'start' });
  });
  await pg.waitForTimeout(200);
  const t8 = await pg.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 8 ·') && e.querySelector('table'));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  console.log('t8', t8);
  if (t8) {
    const need = Math.ceil(t8.y + t8.h + 16);
    if (need > 900) {
      await pg.setViewportSize({ width: 1440, height: Math.min(need + 40, 4000) });
      await pg.waitForTimeout(150);
      const t8b = await pg.evaluate(() => {
        const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 8 ·') && e.querySelector('table'));
        const r = el.getBoundingClientRect();
        return { x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), w: Math.min(r.width + 16, 1440), h: r.height + 16 };
      });
      await pg.screenshot({ path: OUT + '/pc-table-8-caveat.png', clip: t8b });
      console.log('SHOT pc-table-8-caveat.png', t8b);
      await pg.setViewportSize({ width: 1440, height: 900 });
    } else {
      await pg.screenshot({ path: OUT + '/pc-table-8-caveat.png', clip: { x: Math.max(0, t8.x - 8), y: Math.max(0, t8.y - 8), width: Math.min(t8.w + 16, 1440), height: t8.h + 16 } });
      console.log('SHOT pc-table-8-caveat.png');
    }
  }

  // Tab change jump test on Table 2
  await pg.evaluate(() => window.scrollTo(0, 0));
  await pg.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 2 ·') && e.querySelector('table'));
    if (el) el.scrollIntoView({ block: 'start' });
  });
  await pg.waitForTimeout(150);
  const jump = await pg.evaluate(async () => {
    const y0 = window.scrollY;
    const tabs = [...document.querySelectorAll('[role=tab]')].filter(t => ['By population', 'Articulations and savings', 'Students and units'].includes(t.textContent.trim()));
    const results = [];
    for (const tab of tabs) {
      const before = window.scrollY;
      tab.click();
      await new Promise(r => setTimeout(r, 50));
      results.push({ tab: tab.textContent.trim(), before, after: window.scrollY, dy: window.scrollY - before });
    }
    return { y0, results };
  });
  console.log('TAB JUMP', JSON.stringify(jump));

  // sticky first column after horizontal scroll on table 2
  const stickyPc = await pg.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 2 ·') && e.querySelector('table'));
    const wrap = el.querySelector('div'); // first overflow div? might be tabs
    const scroller = [...el.querySelectorAll('div')].find(d => d.querySelector(':scope > table'));
    if (!scroller) return { err: 'no scroller' };
    const td = scroller.querySelector('tbody td');
    const r0 = td.getBoundingClientRect();
    scroller.scrollLeft = 200;
    const r1 = td.getBoundingClientRect();
    return { left0: r0.left, left1: r1.left, dx: r1.left - r0.left, scrollLeft: scroller.scrollLeft, sticky: getComputedStyle(td).position, text: td.innerText };
  });
  console.log('STICKY PC', stickyPc);

  await ctx.close();

  // ---- Phone 390 ----
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', isMobile: true, hasTouch: true });
  const pg2 = await ctx2.newPage();
  const errors2 = [];
  attach(pg2, errors2);
  await pg2.goto(URL0, { waitUntil: 'domcontentloaded' });
  await waitReady(pg2);
  const m390 = await metrics(pg2);
  fs.writeFileSync(OUT + '/metrics-390.json', JSON.stringify({ errors: errors2, m: m390 }, null, 2));
  console.log('PHONE overflow', m390.pageOverflow, 'scrollW', m390.scrollW, 'inner', m390.innerW, 'tables', m390.tableCount);

  // sticky on phone table 2
  const stickyPh = await pg2.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 2 ·') && e.querySelector('table'));
    el.scrollIntoView({ block: 'start' });
    const scroller = [...el.querySelectorAll('div')].find(d => d.querySelector(':scope > table'));
    const td = scroller.querySelector('tbody td');
    const r0 = td.getBoundingClientRect();
    scroller.scrollLeft = 180;
    const r1 = td.getBoundingClientRect();
    const lastTd = scroller.querySelector('tbody tr').lastElementChild;
    const lastR = lastTd.getBoundingClientRect();
    return {
      left0: r0.left, left1: r1.left, dx: Math.round((r1.left - r0.left) * 10) / 10,
      scrollLeft: scroller.scrollLeft, sticky: getComputedStyle(td).position,
      firstText: td.innerText, firstW: Math.round(r0.width),
      lastVisible: lastR.left < window.innerWidth,
      wrapClient: scroller.clientWidth, wrapScroll: scroller.scrollWidth,
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      pageScrollW: document.documentElement.scrollWidth,
    };
  });
  console.log('STICKY PHONE', stickyPh);

  // phone shot of Table 2: expand viewport if needed to capture card top + table + maybe first rows
  await pg2.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 2 ·') && e.querySelector('table'));
    el.scrollIntoView({ block: 'start' });
  });
  await pg2.waitForTimeout(200);
  const t2box = await pg2.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 2 ·') && e.querySelector('table'));
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, topAbs: r.top };
  });
  console.log('t2 phone box', t2box);
  // screenshot the viewport starting at table 2 (typical phone screenshot)
  await pg2.screenshot({ path: OUT + '/phone-table-2.png' });
  console.log('SHOT phone-table-2.png');

  // also after scrolling table horizontally a bit, to show sticky col
  await pg2.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(e => (e.innerText || '').trim().startsWith('Table 2 ·') && e.querySelector('table'));
    const scroller = [...el.querySelectorAll('div')].find(d => d.querySelector(':scope > table'));
    scroller.scrollLeft = 160;
  });
  await pg2.waitForTimeout(150);
  await pg2.screenshot({ path: OUT + '/phone-table-2-scrolled.png' });
  console.log('SHOT phone-table-2-scrolled.png');

  // tab jump on phone
  const jumpPh = await pg2.evaluate(async () => {
    const tabs = [...document.querySelectorAll('[role=tab]')].filter(t => ['By population', 'Articulations and savings', 'Students and units'].includes(t.textContent.trim()));
    const results = [];
    for (const tab of tabs) {
      const before = window.scrollY;
      tab.click();
      await new Promise(r => setTimeout(r, 50));
      results.push({ tab: tab.textContent.trim(), before, after: window.scrollY, dy: window.scrollY - before });
    }
    return results;
  });
  console.log('TAB JUMP PHONE', JSON.stringify(jumpPh));

  await ctx2.close();
  await b.close();
  console.log('DONE errorsPC', errors, 'errorsPH', errors2);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
