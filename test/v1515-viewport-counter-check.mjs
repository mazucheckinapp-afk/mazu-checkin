import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const { chromium } = playwright;
const root = path.resolve(process.argv[2] || 'docs');
const source = fs.readFileSync(path.join(root, 'visitor-counter.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const ridPattern = /^v_[a-f0-9]{32}$/;

assert.equal(version.version, '1.5.15');
assert.equal(version.cacheVersion, 'mazu-checkin-v55');
assert.match(source, /VISITOR_STATS_COOLDOWN_MS = 180000/);
assert.match(source, /IntersectionObserver/);
assert.match(source, /rootMargin: '0px'/);
assert.match(source, /statsReadInFlight/);
assert.match(source, /window\.addEventListener\('pageshow'/);
assert.match(source, /document\.addEventListener\('visibilitychange'/);
assert.match(source, /window\.addEventListener\('online'/);
assert.match(source, /URLSearchParams\(\{ action: 'inc', rid \}\)/);
assert.doesNotMatch(source, /setInterval|no-cors|JSON\.stringify/);
assert.match(sw, /const CACHE = 'mazu-checkin-v55';/);
assert.match(sw, /'\.\/visitor-counter\.js'/);
assert.match(index, /id="siteVisitCount"[^>]*hidden/);

const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const appServer = http.createServer((req, res) => {
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  const file = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
let count = 1286;
let apiMode = 'ok';
let delayRead = false;
const requests = [];
const seen = new Set();
const apiServer = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const headers = { 'access-control-allow-origin':'*', 'content-type':'application/json' };
  const respond = payload => res.writeHead(200, headers).end(JSON.stringify(payload));
  if (url.pathname !== '/exec') return res.writeHead(404, headers).end();
  if (req.method === 'GET') {
    requests.push({ method:'GET' });
    const payload = apiMode === 'error' ? null : apiMode === 'zero' ? { ok:true, count:0 } : { ok:true, count, lastUpdated:'test' };
    if (apiMode === 'error') return res.writeHead(500, headers).end();
    return delayRead ? setTimeout(() => respond(payload), 120) : respond(payload);
  }
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    const values = new URLSearchParams(body);
    const rid = values.get('rid');
    requests.push({ method:'POST', body, rid, contentType:req.headers['content-type'] });
    if (values.get('action') !== 'inc' || !ridPattern.test(rid || '')) return respond({ ok:false, error:'INVALID_RID' });
    const recorded = !seen.has(rid);
    if (recorded) { seen.add(rid); count += 1; }
    return respond({ ok:true, count, lastUpdated:'test', recorded });
  });
});
await new Promise(resolve => appServer.listen(0, 'localhost', resolve));
await new Promise(resolve => apiServer.listen(0, '127.0.0.1', resolve));
const appUrl = `http://localhost:${appServer.address().port}/`;
const apiUrl = `http://127.0.0.1:${apiServer.address().port}/exec`;
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });

async function openPage(context) {
  const page = await context.newPage();
  await page.addInitScript(endpoint => {
    window.__counterNow = 1000000;
    window.__counterForeground = true;
    window.__counterOnline = true;
    window.__counterVisible = false;
    window.__MAZU_VISITOR_COUNTER_TEST__ = { endpoint, now: () => window.__counterNow };
    Object.defineProperty(document, 'visibilityState', { configurable:true, get:() => window.__counterForeground ? 'visible' : 'hidden' });
    Object.defineProperty(navigator, 'onLine', { configurable:true, get:() => window.__counterOnline });
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.id === 'siteVisitCountSentinel') return window.__counterVisible ? { top:100, bottom:101, left:0, right:1, width:1, height:1, x:0, y:100, toJSON() { return this; } } : { top:9000, bottom:9001, left:0, right:1, width:1, height:1, x:0, y:9000, toJSON() { return this; } };
      return originalRect.call(this);
    };
    const observers = [];
    window.IntersectionObserver = class {
      constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
      observe(target) { this.target = target; }
      disconnect() {}
      unobserve() {}
    };
    window.__emitCounterIntersection = visible => {
      window.__counterVisible = visible;
      observers.forEach(observer => observer.callback([{ target:observer.target, isIntersecting:visible }], observer));
    };
  }, apiUrl);
  await page.goto(appUrl, { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('siteVisitCountSentinel'));
  return page;
}

const countByMethod = method => requests.filter(request => request.method === method).length;
try {
  const localContext = await browser.newContext();
  const localPage = await localContext.newPage();
  await localPage.goto(appUrl, { waitUntil:'domcontentloaded' });
  await localPage.waitForTimeout(80);
  assert.equal(requests.length, 0, 'No analytics request is allowed outside production/test mode');
  await localContext.close();

  const context = await browser.newContext({ viewport:{ width:390, height:844 } });
  const page = await openPage(context);
  await page.waitForFunction(() => window.__counterNow && document.querySelector('#siteVisitCountSentinel'));
  await page.waitForTimeout(80);
  assert.equal(countByMethod('POST'), 1, 'Initial page load keeps exactly one V1.5.14 visit POST');
  assert.equal(countByMethod('GET'), 0, 'Hidden statistics region must not GET on initial load');
  assert.match(requests.find(request => request.method === 'POST').contentType, /^application\/x-www-form-urlencoded/);

  await page.locator('[data-panel="guide"]').click();
  await page.evaluate(() => window.__emitCounterIntersection(false));
  await page.waitForTimeout(30);
  assert.equal(countByMethod('GET'), 0, 'Guide panel without visible statistics must not GET');

  await page.evaluate(() => window.__emitCounterIntersection(true));
  await page.waitForFunction(() => document.getElementById('siteVisitCount').textContent === '網站累積造訪次數：1,287 次');
  assert.equal(countByMethod('GET'), 1, 'First visible statistics region must GET once');
  assert.equal(countByMethod('POST'), 1, 'Visibility never adds POST');

  for (let i = 0; i < 4; i += 1) await page.evaluate(() => { window.__emitCounterIntersection(false); window.__emitCounterIntersection(true); });
  await page.waitForTimeout(30);
  assert.equal(countByMethod('GET'), 1, 'Repeated scrolling within cooldown must not GET');

  await page.evaluate(() => { window.__counterNow += 179000; window.__emitCounterIntersection(false); window.__emitCounterIntersection(true); });
  await page.waitForTimeout(30);
  assert.equal(countByMethod('GET'), 1, '179 seconds must remain cooled down');
  await page.evaluate(() => { window.__counterNow += 1000; window.__emitCounterIntersection(false); window.__emitCounterIntersection(true); });
  await page.waitForFunction(() => window.__counterNow === 1180000);
  await page.waitForTimeout(50);
  assert.equal(countByMethod('GET'), 2, 'A new visible event at 180 seconds must GET once');
  await page.evaluate(() => { window.__counterNow += 999999; });
  await page.waitForTimeout(80);
  assert.equal(countByMethod('GET'), 2, 'Staying visible must not create automatic polling');

  await page.evaluate(() => { window.__counterForeground = false; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow')); window.__emitCounterIntersection(true); });
  await page.waitForTimeout(30);
  assert.equal(countByMethod('GET'), 2, 'Background lifecycle events must not GET');
  await page.evaluate(() => { window.__counterForeground = true; window.__counterNow += 180000; document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(50);
  assert.equal(countByMethod('GET'), 3, 'Foreground resume with visible region after cooldown must GET');

  delayRead = true;
  await page.evaluate(() => { window.__counterNow += 180000; window.dispatchEvent(new Event('online')); window.dispatchEvent(new Event('pageshow')); window.__emitCounterIntersection(true); });
  await page.waitForTimeout(20);
  assert.equal(countByMethod('GET'), 4, 'Simultaneous lifecycle events must create one single-flight GET');
  await page.waitForTimeout(160);
  delayRead = false;

  await page.evaluate(() => { window.__counterOnline = false; window.__counterNow += 180000; window.dispatchEvent(new Event('online')); window.__emitCounterIntersection(true); });
  await page.waitForTimeout(30);
  assert.equal(countByMethod('GET'), 4, 'Offline visible region must not GET');
  await page.evaluate(() => { window.__counterOnline = true; window.dispatchEvent(new Event('online')); });
  await page.waitForTimeout(50);
  assert.equal(countByMethod('GET'), 5, 'Online recovery may GET only when visible and cooled down');

  for (const width of [320, 375, 390, 414, 430]) {
    await page.setViewportSize({ width, height:844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Counter layout overflow at ${width}px`);
  }
  await page.setViewportSize({ width:1280, height:900 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Counter layout overflow on desktop');
  await page.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v1515-viewport-counter.png', fullPage:true });
  await context.close();

  for (const mode of ['zero', 'error']) {
    apiMode = mode;
    const scenarioContext = await browser.newContext();
    const scenarioPage = await openPage(scenarioContext);
    await scenarioPage.locator('[data-panel="guide"]').click();
    await scenarioPage.evaluate(() => window.__emitCounterIntersection(true));
    await scenarioPage.waitForTimeout(80);
    assert.equal(await scenarioPage.locator('#siteVisitCount').isHidden(), true, `${mode} must hide the statistics text`);
    assert.ok(await scenarioPage.locator('#siteVisitCountSentinel').count(), `${mode} must keep the sentinel available`);
    await scenarioContext.close();
  }
  console.log(`PASS V1.5.15: POST=${countByMethod('POST')}, GET=${countByMethod('GET')}; viewport-only GET, 180s cooldown, foreground/online lifecycle, single-flight, hidden states, responsive layout`);
} finally {
  await browser.close();
  await new Promise(resolve => appServer.close(resolve));
  await new Promise(resolve => apiServer.close(resolve));
}
