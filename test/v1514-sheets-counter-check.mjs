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
const apiPath = '/exec';
const ridPattern = /^v_[a-f0-9]{32}$/;

assert.equal(version.version, '1.5.14');
assert.equal(version.cacheVersion, 'mazu-checkin-v54');
assert.match(source, /URLSearchParams\(\{ action: 'inc', rid \}\)/);
assert.match(source, /application\/x-www-form-urlencoded;charset=UTF-8/);
assert.match(source, /\^v_\[a-f0-9\]\{32\}\$/);
assert.match(source, /RID_TTL_MS = 8 \* 60 \* 60 \* 1000/);
assert.doesNotMatch(source, /no-cors|JSON\.stringify|goatcounter/i);
assert.match(index, /\.\/visitor-counter\.js/);
assert.doesNotMatch(index, /goatcounter/i);
assert.match(index, /id="siteVisitCount"[^>]*hidden/);
assert.ok(index.indexOf('id="siteVisitCount"') < index.indexOf('媽祖智慧打卡｜學生專題製作，非廟方官方服務'));
assert.match(sw, /const CACHE = 'mazu-checkin-v54';/);
assert.match(sw, /'\.\/visitor-counter\.js'/);
assert.doesNotMatch(sw, /goatcounter/i);
assert.equal(fs.existsSync(path.join(root, 'goatcounter.js')), false);

const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const appServer = http.createServer((req, res) => {
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  const file = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
let count = 1286;
const seen = new Set();
const requests = [];
const apiServer = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const headers = { 'access-control-allow-origin':'*', 'content-type':'application/json' };
  if (url.pathname === '/invalid') return res.writeHead(200, headers).end(JSON.stringify({ ok:true, count:'not-a-number' }));
  if (url.pathname === '/zero') {
    if (req.method === 'GET') return res.writeHead(200, headers).end(JSON.stringify({ ok:true, count:0 }));
    return res.writeHead(200, headers).end(JSON.stringify({ ok:true, count:0, recorded:true, lastUpdated:'test' }));
  }
  if (url.pathname !== apiPath) return res.writeHead(404, headers).end();
  if (req.method === 'GET') return res.writeHead(200, headers).end(JSON.stringify({ ok:true, count, lastUpdated:'test' }));
  if (req.method !== 'POST') return res.writeHead(405, headers).end();
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    const values = new URLSearchParams(body);
    const rid = values.get('rid');
    requests.push({ method:req.method, body, contentType:req.headers['content-type'], rid });
    if (values.get('action') !== 'inc' || !ridPattern.test(rid || '')) return res.writeHead(200, headers).end(JSON.stringify({ ok:false, error:'INVALID_RID' }));
    const recorded = !seen.has(rid);
    if (recorded) { seen.add(rid); count += 1; }
    return res.writeHead(200, headers).end(JSON.stringify({ ok:true, count, lastUpdated:'test', recorded }));
  });
});
await new Promise(resolve => appServer.listen(0, 'localhost', resolve));
await new Promise(resolve => apiServer.listen(0, '127.0.0.1', resolve));
const appUrl = `http://localhost:${appServer.address().port}/`;
const apiUrl = `http://127.0.0.1:${apiServer.address().port}${apiPath}`;
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });

async function openCounterPage(context, endpoint = apiUrl) {
  const page = await context.newPage();
  await page.addInitScript(endpointValue => { window.__MAZU_VISITOR_COUNTER_TEST__ = { endpoint:endpointValue }; }, endpoint);
  await page.goto(appUrl, { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => !document.getElementById('siteVisitCount').hidden || document.getElementById('siteVisitCount').textContent === '');
  return page;
}

try {
  const noTestContext = await browser.newContext();
  const noTestPage = await noTestContext.newPage();
  await noTestPage.goto(appUrl, { waitUntil:'domcontentloaded' });
  await noTestPage.waitForTimeout(100);
  assert.equal(requests.length, 0, 'Local non-test page must not record a visit');
  await noTestContext.close();

  const firstContext = await browser.newContext({ viewport:{ width:390, height:844 } });
  const first = await openCounterPage(firstContext);
  const counter = first.locator('#siteVisitCount');
  await first.waitForFunction(() => document.getElementById('siteVisitCount').textContent === '網站累積造訪次數：1,287 次');
  assert.equal(await counter.isHidden(), false);
  assert.equal(requests.length, 1);
  assert.match(requests[0].contentType, /^application\/x-www-form-urlencoded/);
  assert.match(requests[0].body, /^action=inc&rid=v_[a-f0-9]{32}$/);
  const firstRid = requests[0].rid;
  const beforePanels = requests.length;
  for (const panel of ['explore', 'assistant', 'records', 'stamps', 'guide']) await first.locator(`[data-panel="${panel}"]`).click();
  assert.equal(requests.length, beforePanels, 'Panel switches must not create visitor writes');
  for (const width of [320, 375, 390, 414, 430]) {
    await first.setViewportSize({ width, height:844 });
    assert.equal(await first.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Counter overflows at ${width}px`);
    assert.equal(await counter.evaluate(node => getComputedStyle(node).whiteSpace), 'nowrap');
  }
  await first.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v1514-visitor-counter-mobile.png', fullPage:true });
  await first.setViewportSize({ width:1280, height:900 });
  assert.equal(await first.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await first.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v1514-visitor-counter-desktop.png', fullPage:true });
  await first.close();

  const repeated = await openCounterPage(firstContext);
  await repeated.waitForFunction(() => document.getElementById('siteVisitCount').textContent === '網站累積造訪次數：1,287 次');
  assert.equal(requests.at(-1).rid, firstRid);
  assert.equal(count, 1287, 'Duplicate rid must not increase server count');
  await firstContext.close();

  const concurrentA = await browser.newContext();
  const concurrentB = await browser.newContext();
  const [pageA, pageB] = await Promise.all([openCounterPage(concurrentA), openCounterPage(concurrentB)]);
  await Promise.all([
    pageA.waitForFunction(() => !document.getElementById('siteVisitCount').hidden),
    pageB.waitForFunction(() => !document.getElementById('siteVisitCount').hidden)
  ]);
  assert.equal(count, 1289, 'Two isolated concurrent visitors must be recorded exactly once each');
  await concurrentA.close(); await concurrentB.close();

  for (const endpoint of [`http://127.0.0.1:1${apiPath}`, `http://127.0.0.1:${apiServer.address().port}/invalid`, `http://127.0.0.1:${apiServer.address().port}/zero`]) {
    const context = await browser.newContext();
    const page = await openCounterPage(context, endpoint);
    await page.waitForTimeout(100);
    assert.equal(await page.locator('#siteVisitCount').isHidden(), true, `Counter must hide for ${endpoint}`);
    assert.equal(await page.locator('#siteVisitCount').textContent(), '');
    await context.close();
  }
  console.log(`PASS V1.5.14: form-urlencoded cross-origin mock writes, duplicate rid suppression, concurrent writes, error hiding, production-only guard, placement and responsive display; final isolated count=${count}`);
} finally {
  await browser.close();
  await new Promise(resolve => appServer.close(resolve));
  await new Promise(resolve => apiServer.close(resolve));
}
