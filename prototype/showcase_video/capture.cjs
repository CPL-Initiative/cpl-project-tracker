// Captures the public pages the film shows, at 1920 wide and 2x, into shots/. Public pages only: no sign-in, no form is
// submitted, nothing is uploaded. node capture.cjs [name ...]
const { chromium } = require('playwright'); const fs = require('fs');
const only = process.argv.slice(2); const want = n => !only.length || only.includes(n);
const meta = {};
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const open = async (u, wait = 3500) => { const p = await ctx.newPage(); await p.goto(u, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {}); await p.waitForTimeout(wait); return p; };
  const box = async (p, loc) => { try { const r = await loc.first().boundingBox({ timeout: 4000 }); const sy = await p.evaluate(() => scrollY); return r && { x: Math.round(r.x), y: Math.round(r.y + sy), w: Math.round(r.width), h: Math.round(r.height) }; } catch (e) { return null; } };
  const shot = async (p, name, full = true, boxes = {}) => {
    await p.screenshot({ path: `shots/${name}.png`, fullPage: full });
    const m = { h: await p.evaluate(() => document.documentElement.scrollHeight), url: p.url(), boxes: {} };
    for (const [k, loc] of Object.entries(boxes)) m.boxes[k] = await box(p, loc);
    meta[name] = m; console.log(name, JSON.stringify(m));
  };
  if (want('portal')) {
    const p = await open('https://creditforbeingyou.org/main/student');
    await p.getByRole('button', { name: 'Essential Only' }).click().catch(() => {}); await p.waitForTimeout(800);
    for (let y = 0; y < 5600; y += 700) { await p.evaluate(v => scrollTo(0, v), y); await p.waitForTimeout(350); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600);
    await shot(p, 'portal', true, { hero: p.getByRole('heading', { name: /Get Credit for Being/ }), ways: p.getByText('WAYS TO DEMONSTRATE YOUR KNOWLEDGE'), mil: p.getByText('Military Service/ Training'), ind: p.getByText('Industry, State, and Federal Training'), exam: p.getByText('Standardized Exams', { exact: true }), waysBox: p.getByText('WAYS TO DEMONSTRATE YOUR KNOWLEDGE').locator('xpath=ancestor::section[1]') });
    await p.close();
  }
  if (want('cabrillo')) {
    const p = await open('https://cpldashboardcccco.azurewebsites.net/CABC', 5000);
    await shot(p, 'cabrillo', true, { petition: p.getByRole('button', { name: /Petition for CPL/ }), contacts: p.getByText('CPL Coordinator'), approved: p.getByText('The following courses are approved'), intro: p.getByText('Save Time and Money'), email: p.getByText('sadecell@cabrillo.edu'), card1: p.getByText('ACCT 151A') });
    await p.close();
  }
  if (want('adopt')) {
    const p = await open('https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses', 6000);
    await p.setViewportSize({ width: 1920, height: 1700 });
    await p.getByText('Non-Military Credit', { exact: true }).click(); await p.waitForTimeout(5000);
    await shot(p, 'adopt_nonmil', false, { tab: p.getByText('Non-Military Credit', { exact: true }), qa: p.getByRole('button', { name: 'Request Quick Adopt' }), head: p.getByText('Most Common Credit Recommendations'), note: p.getByText(/^Note:/), adopted: p.getByText('Colleges Adopted'), count: p.getByText('Student Count'), qa2: p.getByRole('button', { name: 'Request Quick Adopt' }).nth(40), cards: p.getByText('CCC Statewide Recommendations Only'), expand: p.getByText('Click to expand') });
    console.log('TEXT', (await p.evaluate(() => document.querySelector('main') ? document.querySelector('main').innerText : document.body.innerText)).replace(/\s*\n\s*/g, ' | ').slice(0, 1800));
    await p.close();
  }
  if (want('funding')) {
    const p = await open('https://cpl-initiative.github.io/cpl-project-tracker/funding-model/');
    await p.locator('tr', { hasText: 'Statewide' }).first().click(); await p.waitForTimeout(1200);
    await shot(p, 'funding', true, { h1: p.getByRole('heading', { level: 1 }), h2: p.getByRole('heading', { name: 'Funding by institution' }), statewide: p.locator('tr', { hasText: 'Statewide' }), p4: p.getByText('Priority 4 (CR) Career attainment'), table: p.locator('table').first(), count: p.getByText(/118 institutions/), max: p.getByRole('columnheader', { name: /Max Funds/ }), qual: p.getByRole('columnheader', { name: /Funds Qualified So Far/ }), firstCollege: p.locator('tr', { hasText: 'Alameda' }) });
    await p.close();
  }
  if (want('dashboard')) {
    const p = await open('https://cpldashboardcccco.azurewebsites.net/insights/dashboard', 7000);
    await shot(p, 'dashboard', false, { served: p.getByText('STUDENTS SERVED'), savings: p.getByText('SAVINGS', { exact: true }), eligible: p.getByText('ELIGIBLE UNITS'), impact: p.getByText('20-YEAR IMPACT') });
    console.log('KPI', (await p.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').match(/STUDENTS SERVED.{0,700}/)[0]);
    console.log('ALL', (await p.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').match(/ALL COLLEGES.{0,120}/)[0]);
    await p.close();
  }
  if (want('cplai')) {
    const p = await open('https://map.rccd.edu/CPL-AI/', 5000);
    await shot(p, 'cplai', true, { h1: p.getByRole('heading', { level: 1 }), notice: p.getByText(/These recommendations are intended/), find: p.getByText('Find recommendations'), count: p.getByText(/33,\d+ recommendations/), search: p.getByPlaceholder(/Search by certification/), pill: p.getByText('33,232 recommendations', { exact: true }), bycert: p.getByText('Start with 115 industry credentials'), cert: p.locator('#certification-filter') });
    const sels = await p.evaluate(() => [...document.querySelectorAll('select')].map(s => ({ id: s.id, n: s.options.length, first: [...s.options].slice(0, 4).map(o => o.text) })));
    console.log('SELECTS', JSON.stringify(sels));
    const opt = await p.evaluate(() => { const s = document.querySelectorAll('select')[0]; const o = [...s.options].find(o => /Security\+/.test(o.text)); return o && o.text; });
    console.log('OPT', opt);
    if (opt) { await p.locator('select').first().selectOption({ label: opt }); await p.getByRole('button', { name: 'Apply filters' }).click(); await p.waitForTimeout(4000); }
    await shot(p, 'cplai_secplus', true, { find: p.getByText('Find recommendations'), results: p.getByText(/^Showing 1/), tier: p.locator('#tier-filter'), cert: p.locator('#certification-filter'), apply: p.getByRole('button', { name: 'Apply filters' }), row1: p.getByText('View recommendation').first(), faculty: p.locator(':not(option)', { hasText: /^Faculty interpretation$/ }).last(), limited: p.locator(':not(option)', { hasText: /^Limited evidence$/ }).last(), strong: p.locator(':not(option)', { hasText: /^Strong evidence$/ }).last() });
    console.log('TEXT', (await p.evaluate(() => document.body.innerText)).replace(/\s*\n\s*/g, ' | ').match(/Evidence tier.{0,1500}/s)?.[0]);
    await p.close();
  }
  if (want('sierra')) {
    const p = await open('https://cpl-initiative.github.io/cpl-project-tracker/sierra/');
    await shot(p, 'sierra', false, { input: p.getByRole('textbox'), chip: p.getByText('Where can students get college credit for NCCER or OSHA certifications?'), ask: p.getByRole('button', { name: 'Ask', exact: true }), beta: p.getByText(/Sierra is in beta/) });
    await p.getByRole('textbox').first().fill('Where can students get college credit for NCCER or OSHA certifications?'); await p.waitForTimeout(500);
    await shot(p, 'sierra_typed', false, {});
    await p.close();
  }
  if (want('overview')) {
    const p = await open('https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-initiative-overview/');
    await shot(p, 'overview', false, {});
    await p.close();
  }
  const mp = 'shots/meta.json'; const old = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp)) : {};
  fs.writeFileSync(mp, JSON.stringify(Object.assign(old, meta, { captured_at: new Date().toISOString() }), null, 1));
  await b.close();
})();
