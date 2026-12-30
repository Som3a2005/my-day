// Every screen at 4 phone widths. Run: node tests/layout.cjs
// Uses invented data only.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), os = require('os');
const root = path.join(__dirname, '..'); const M = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const asked = []; let ok = 0; const pass = (t) => { ok++; console.log('ok  ', t); };
const add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const week = (title = 'Test run', t = '16:00') => JSON.stringify({ format: 1, week_start: '2027-01-01', note: 'Test note', setup: { start: '2027-01-01', race_date: '2027-11-10', race_name: 'the test race', three: ['One', 'Two', 'Three'], tiny: ['a', 'b', 'c'], finish_lines: [{ date: '2027-01-29', title: 'Test goal' }] }, days: Array.from({ length: 7 }, (_, i) => ({ date: add('2027-01-01', i), training: [{ time: t, title, kind: 'run', minutes: 30, if_tired: 'TIRED VERSION', stop_if: 'STOP TEXT' }], meals: [{ time: '09:00', name: 'Test meal', how: ['x'] }], checklist: ['Extra'], private_note: '<img src=x onerror=alert(1)> SECRETNOTE' })) });
const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0].replace(/^\/app/, '')); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': M[f.split('.').pop()] || 'text/plain' }); r.end(b || ''); }); });
srv.listen(0, async () => {
  const U = `http://localhost:${srv.address().port}/app/`; const b = await chromium.launch(); const errs = [];
  try {
    const c = await b.newContext({ viewport: { width: 393, height: 852 }, timezoneId: 'America/New_York', hasTouch: true, acceptDownloads: true }); const p = await c.newPage(); p.setDefaultTimeout(4000);
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('request', (r) => { if (!r.url().startsWith(U) && !/^(blob|data):/.test(r.url())) asked.push(r.url()); });
    await p.clock.install({ time: new Date('2027-01-01T10:20:00+02:00') });
    const at = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(60); };
    const when = async (t) => { await p.clock.setSystemTime(new Date(t)); await p.reload(); await p.waitForSelector('.dayno, .bar'); };
    const cnt = async () => (await p.waitForTimeout(120), p.$$eval('.cnt b', (x) => x.map((e) => +e.textContent))); const btn = (t) => p.getByRole('button', { name: t, exact: true });
    const imp = async (t) => { await at('import'); await p.fill('#pl', t); await btn('Check it').click(); };
    await p.goto(U); await p.waitForSelector('.dayno'); await imp(week()); await btn('Save this plan').click(); await p.waitForSelector('.dayno');
    assert.match(await p.textContent('.head'), /DAY 1/); assert.match(await p.textContent('.head'), /313 days/); pass('import sets day 1 and 313 days left (phone in another time zone)');
    for (const w of [320, 375, 393, 430]) { await p.setViewportSize({ width: w, height: 700 }); for (const h of ['', 'cal', 'day/2027-01-01', 'session/2027-01-01/Test%20run', 'road', 'more', 'import', 'reports', 'habits', 'prayers', 'reminders', 'coach', 'backup']) { await at(h); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(o <= 0, `${h} is too wide at ${w}: ${o}`); const small = await p.$$eval('button', (x) => x.filter((q) => q.offsetParent && q.getBoundingClientRect().height < 43.5).map((q) => q.textContent + q.getBoundingClientRect().height)); assert.deepEqual(small, [], h); } } pass('fits 4 phone widths, every button is at least 44 high');
    assert.deepEqual(asked, []); assert.deepEqual(errs, []); pass('no request ever left for another website, no errors');
    console.log(`\n${ok} checks passed`);
  } catch (e) { console.error('FAILED after', ok, e, errs); process.exitCode = 1; } finally { await b.close(); srv.close(); }
});
