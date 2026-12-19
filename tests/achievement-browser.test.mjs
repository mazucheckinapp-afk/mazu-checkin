import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const root = path.resolve(process.argv[2] || 'docs');
const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const server = http.createServer((req, res) => { const clean = decodeURIComponent(req.url.split('?')[0]); const file = clean === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${clean}`); if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end(); res.writeHead(200, {'content-type':mime[path.extname(file)] || 'application/octet-stream'}); fs.createReadStream(file).pipe(res); });
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const { chromium } = playwright;
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });
try {
  const context = await browser.newContext({viewport:{width:320,height:844}});
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://localhost:${server.address().port}/`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => Boolean(window.mazuAchievements && document.querySelector('#achievementCard')));
  // Simulate a V1.5.16 local record set only in this isolated browser profile.
  await page.evaluate(async () => { const temples = await fetch('./temple_data.json').then(r => r.json()); const records = new Map(temples.map(t => [t.id, {id:t.id, verified:true}])); document.dispatchEvent(new CustomEvent('mazu-render', {detail:{temples, records}})); });
  await page.locator('[data-panel="stamps"]').click();
  await page.locator('[data-achievement-toggle]').click();
  assert.equal(await page.locator('[data-achievement-share]').count(), 3, 'all three unlocked achievements can share');
  assert.equal(await page.locator('.achievement-detail-card.locked').count(), 0, 'all 35 records unlock all cards');
  for (const id of ['classic','free','master']) {
    await page.locator(`[data-achievement-share="${id}"]`).click();
    await page.waitForSelector('.achievement-share-sheet[open] .share-preview');
    await page.waitForFunction(() => { const img = document.querySelector('.achievement-share-sheet .share-preview'); return img?.complete && img.naturalWidth > 0; });
    assert.equal(await page.locator('.achievement-share-sheet .share-preview').evaluate(img => img.complete && img.naturalWidth === 1080 && img.naturalHeight === 1080), true, `${id} PNG preview`);
    await page.locator('.achievement-share-sheet [data-a="close"]').click();
  }
  await page.evaluate(async () => { const temples = await fetch('./temple_data.json').then(r => r.json()); const records = new Map(temples.slice(0, 6).map(t => [t.id, {id:t.id, verified:true}])); records.set('test_point_36_jiadong_tianhou', {id:'test_point_36_jiadong_tianhou', verified:true}); document.dispatchEvent(new CustomEvent('mazu-render', {detail:{temples, records}})); });
  await page.locator('[data-achievement-toggle]').click(); await page.locator('[data-achievement-toggle]').click();
  assert.equal(await page.locator('[data-achievement-share]').count(), 0, 'locked achievements cannot share');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, '320px no horizontal overflow');
  assert.deepEqual(errors, []); await context.close();
  console.log('achievement-browser: PASS');
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
