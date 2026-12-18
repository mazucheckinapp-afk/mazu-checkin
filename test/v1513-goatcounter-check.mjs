import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const { chromium } = playwright;
const root = path.resolve(process.argv[2] || 'docs');
const counterUrl = 'https://mazu-checkin.goatcounter.com/counter/TOTAL.json';
const countUrl = 'https://mazu-checkin.goatcounter.com/count';
const source = fs.readFileSync(path.join(root, 'goatcounter.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

assert.match(source, /https:\/\/gc\.zgo\.at\/count\.js/);
assert.match(source, /https:\/\/mazu-checkin\.goatcounter\.com\/count/);
assert.match(source, /https:\/\/mazu-checkin\.goatcounter\.com\/counter\/TOTAL\.json/);
assert.match(source, /window\.location\.origin === PRODUCTION_ORIGIN/);
assert.match(source, /!navigator\.webdriver/);
assert.match(source, /no_events: true/);
assert.match(index, /id="siteVisitCount"[^>]*hidden/);
assert.match(index, /\.\/goatcounter\.js/);
assert.match(sw, /const CACHE = 'mazu-checkin-v53';/);
assert.match(sw, /'\.\/goatcounter\.js'/);

const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  const file = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });

async function visit(value, reject = false) {
  const context = await browser.newContext({ viewport:{ width:390, height:844 } });
  const page = await context.newPage();
  const goatRequests = [];
  page.on('request', request => { if (request.url().includes('goatcounter.com') || request.url().includes('gc.zgo.at')) goatRequests.push(request.url()); });
  await page.addInitScript(({ value, reject }) => {
    window.__MAZU_GOATCOUNTER_TEST__ = {
      fetch: async () => {
        if (reject) throw new Error('offline');
        return new Response(JSON.stringify(value), { status:200, headers:{ 'content-type':'application/json' } });
      }
    };
  }, { value, reject });
  await page.goto(url, { waitUntil:'domcontentloaded' });
  await page.locator('[data-panel="guide"]').click();
  await page.waitForTimeout(50);
  return { context, page, goatRequests };
}

try {
  const positive = await visit({ count:'1,286' });
  const visible = positive.page.locator('#siteVisitCount');
  assert.equal(await visible.isHidden(), false);
  assert.equal(await visible.textContent(), '網站累積造訪次數：1,286 次');
  for (const width of [320, 375, 390, 414, 430]) {
    await positive.page.setViewportSize({ width, height:844 });
    assert.equal(await positive.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Counter layout overflows at ${width}px`);
    assert.equal(await visible.isHidden(), false);
  }
  for (const panel of ['explore', 'assistant', 'records', 'stamps', 'guide']) await positive.page.locator(`[data-panel="${panel}"]`).click();
  await positive.page.locator('[data-info="privacy"]').click();
  assert.equal(await positive.page.locator('#infoBody').textContent().then(value => value.includes('正式網站使用 GoatCounter 統計網站造訪次數、來源、國家及瀏覽器語言。')), true, 'Privacy disclosure missing');
  await positive.page.locator('#infoClose').click();
  await positive.page.setViewportSize({ width:1280, height:900 });
  assert.equal(await positive.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Counter layout overflows on desktop');
  assert.deepEqual(positive.goatRequests, [], 'Automated/local testing must not call GoatCounter');
  assert.equal(await positive.page.locator('script[data-goatcounter]').count(), 0, 'Official tracker must not load outside the production origin');
  await positive.page.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v1513-goatcounter-positive.png', fullPage:true });
  await positive.context.close();

  for (const scenario of [{ value:{ count:'0' } }, { value:{ count:'invalid' } }, { value:null, reject:true }]) {
    const result = await visit(scenario.value, scenario.reject);
    const counter = result.page.locator('#siteVisitCount');
    assert.equal(await counter.isHidden(), true, 'Zero, invalid, or failed counter response must be hidden');
    assert.equal(await counter.textContent(), '');
    await result.context.close();
  }
  console.log(`PASS V1.5.13: official endpoint ${countUrl}, public JSON ${counterUrl}, production-only loading, formatted positive count, hidden failure states, and no local test requests`);
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
