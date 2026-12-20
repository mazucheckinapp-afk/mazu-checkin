import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';
const { chromium } = playwright;

const root = path.resolve(process.argv[2] || 'docs');
const runner = 'C:/Users/MiracleMind_Admin/.codex/test36-runner';
const templeData = JSON.parse(fs.readFileSync(path.join(root, 'temple_data.json'), 'utf8'));
const temple = templeData.find(item => item.id === 'temple_01');
const testPoint = JSON.parse(fs.readFileSync(path.join(root, 'test_points.json'), 'utf8')).points[0];
const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const server = http.createServer((req,res) => {
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  const file = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, {'content-type':mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const image = { name:'checkin.png', mimeType:'image/png', buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLefAAAAABJRU5ErkJggg==', 'base64') };
const checkNoHorizontalOverflow = async (page, label) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `${label}: horizontal overflow`);

await new Promise(resolve => server.listen(0, 'localhost', resolve));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
const errors = [];
try {
  const context = await browser.newContext({viewport:{width:390,height:844}});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({temple, testPoint}) => {
    let target = {...temple}; const watchers = new Map(); let next = 1;
    const point = () => ({coords:{latitude:target.latitude,longitude:target.longitude,accuracy:8},timestamp:Date.now()});
    navigator.geolocation.getCurrentPosition = ok => queueMicrotask(() => ok(point()));
    navigator.geolocation.watchPosition = ok => { const id=next++; watchers.set(id,ok); queueMicrotask(() => ok(point())); return id; };
    navigator.geolocation.clearWatch = id => watchers.delete(id);
    window.confirm = () => true;
    window.__v155 = { setTarget(value) { target=value; for (const cb of watchers.values()) cb(point()); }, official:() => window.mazuPilgrimage.getState().records.size };
  }, {temple, testPoint});
  await page.goto(url, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => Boolean(window.mazuPilgrimage?.getState?.().journey && document.querySelector('[data-checkin="temple_01"]')));
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller && window.mazuPilgrimage?.getState?.().journey));
  await page.locator('[data-panel="guide"]').click();
  const installGuide = page.locator('#guide > .section-head + .card');
  await page.waitForFunction(() => document.querySelector('#guide > .section-head + .card')?.textContent.includes('建議使用 Google Chrome 開啟本站'));
  assert.equal(await installGuide.textContent().then(text => text.includes('iPhone 安裝方式') && text.includes('Android 安裝方式') && text.includes('建議使用 Google Chrome 開啟本站') && text.includes('Chrome 右上角「⋮」選單') && text.includes('LINE 內建瀏覽器')), true, 'dual-platform install copy');
  assert.deepEqual(await page.locator('#guide > .section-head + .card > h3').allTextContents(), ['iPhone 安裝方式', 'Android 安裝方式', '拍照打卡'], 'install guide order');
  await page.locator('[data-panel="explore"]').click();
  for (const width of [320,360,375,390,430]) {
    await page.setViewportSize({width,height:844});
    await checkNoHorizontalOverflow(page, `${width}px page`);
    await page.locator('[data-checkin="temple_01"]').click();
    await page.waitForSelector('#modal[open]');
    await checkNoHorizontalOverflow(page, `${width}px formal dialog`);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('modal')).overflowY), 'auto', `${width}px formal vertical scroll`);
    assert.equal(await page.evaluate(() => document.body.classList.contains('checkin-dialog-open')), true, `${width}px background locked`);
    await page.locator('#cancel').click();
    await page.waitForFunction(() => !document.getElementById('modal').open && !document.body.classList.contains('checkin-dialog-open'));
    assert.equal(await page.evaluate(() => document.body.classList.contains('checkin-dialog-open')), false, `${width}px background restored`);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-checkin="temple_01"]').click(); await page.waitForSelector('#modal[open]');
  await page.locator('#photo1Album').setInputFiles(image); await page.locator('#photo2Album').setInputFiles(image);
  await page.waitForFunction(() => !document.getElementById('preview1').hidden && !document.getElementById('preview2').hidden);
  await page.locator('[data-photo-remove="2"]').click();
  assert.equal(await page.locator('#photo2Album').inputValue(), '', 'formal second photo delete');
  await page.locator('#photo2Album').setInputFiles(image);
  await page.locator('#reflection').fill('候選版瀏覽器驗收心得');
  await checkNoHorizontalOverflow(page, 'formal photo and reflection');
  await page.locator('#cancel').click(); await page.waitForFunction(() => !document.getElementById('modal').open && !document.body.classList.contains('checkin-dialog-open'));
  assert.equal(await page.evaluate(() => document.body.classList.contains('checkin-dialog-open')), false, 'formal close restores background');

  await page.evaluate(point => window.__v155.setTarget(point), testPoint);
  await page.locator('#testModeToggle').click(); await page.waitForSelector('#testCheckin');
  for (const width of [320,360,375,390,430]) {
    await page.setViewportSize({width,height:844}); await page.locator('#testCheckin').click(); await page.waitForSelector('#testPointDialog[open]');
    await checkNoHorizontalOverflow(page, `${width}px test dialog`);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('testPointDialog')).overflowY), 'auto', `${width}px test vertical scroll`);
    await page.locator('#testCancel').click(); await page.waitForFunction(() => !document.getElementById('testPointDialog').open && !document.body.classList.contains('checkin-dialog-open'));
    assert.equal(await page.evaluate(() => document.body.classList.contains('checkin-dialog-open')), false, `${width}px test background restored`);
  }
  await page.setViewportSize({width:390,height:844}); await page.locator('#testCheckin').click(); await page.waitForSelector('#testPointDialog[open]');
  await page.locator('#testPhoto1Album').setInputFiles(image); await page.locator('#testPhoto2Album').setInputFiles(image);
  await page.waitForFunction(() => !document.getElementById('testPreview1').hidden && !document.getElementById('testPreview2').hidden);
  await page.locator('[data-test-photo-remove="2"]').click(); assert.equal(await page.locator('#testPhoto2Album').inputValue(), '', 'test second photo delete');
  await page.locator('#testPhoto2Album').setInputFiles(image); await page.locator('#testReflection').fill('第36測試隔離心得'); await checkNoHorizontalOverflow(page, 'test photo and reflection');
  await page.locator('#testPointForm').evaluate(form => form.requestSubmit());
  await page.waitForFunction(() => !document.getElementById('testPointDialog').open);
  assert.equal(await page.evaluate(async () => (await window.mazuTestPoints.list('test_point_36_jiadong_tianhou')).length), 1, 'test record stored');
  assert.equal(await page.evaluate(() => window.__v155.official()), 0, 'test record isolated from official data');
  await page.locator('#testClear').click(); await page.waitForFunction(async () => !(await window.mazuTestPoints.list('test_point_36_jiadong_tianhou')).length);

  await page.evaluate(point => window.__v155.setTarget(point), temple);
  await page.locator('[data-panel="explore"]').click(); await page.locator('[data-checkin="temple_01"]').click(); await page.waitForSelector('#modal[open]');
  await page.locator('#photo1Album').setInputFiles(image); await page.waitForFunction(() => !document.getElementById('preview1').hidden);
  await page.locator('#confirm').click(); await page.waitForFunction(() => !document.getElementById('modal').open && window.mazuPilgrimage.getState().records.get('temple_01')?.verified);
  assert.equal(await page.evaluate(() => window.__v155.official()), 1, 'official record stored separately');
  await context.setOffline(true); await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller && window.mazuPilgrimage?.getState?.().records.get('temple_01')?.verified));
  assert.equal(await page.evaluate(() => window.mazuPilgrimage.getState().records.get('temple_01').photos.length), 1, 'offline reload retains check-in record');
  await context.setOffline(false);
  await context.close();

  const ios = await browser.newContext({viewport:{width:390,height:844}, userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'});
  const iosPage = await ios.newPage(); iosPage.on('pageerror', error => errors.push(error.message));
  await iosPage.goto(`${url}?install=1#install-guide`, {waitUntil:'domcontentloaded'});
  await iosPage.locator('#install').click();
  await iosPage.waitForSelector('#smart-install-dialog[open]');
  await iosPage.waitForSelector('#smart-install-dialog[open]');
  assert.equal(await iosPage.locator('.smart-install-visual').getAttribute('src'), './images/install-guide-iphone.webp', 'iOS guide uses WebP');
  assert.equal(await iosPage.locator('.smart-install-visual').evaluate(img => img.complete && img.naturalWidth > 0), true, 'iOS guide WebP renders');
  assert.equal(await iosPage.locator('.smart-install-visual').evaluate(img => getComputedStyle(img).height !== 'auto' || img.clientHeight > 0), true, 'iOS guide scales');
  await iosPage.evaluate(() => navigator.serviceWorker.ready); await iosPage.reload({waitUntil:'domcontentloaded'}); await iosPage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await ios.setOffline(true); await iosPage.reload({waitUntil:'domcontentloaded'}); await iosPage.locator('#install').click(); await iosPage.waitForSelector('.smart-install-visual');
  assert.equal(await iosPage.locator('.smart-install-visual').evaluate(img => img.complete && img.naturalWidth > 0), true, 'offline iOS guide WebP renders');
  await ios.close();
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({status:'PASS', widths:[320,360,375,390,430], formalAndTestDialogs:true, offline:true, isolation:true, iosGuideWebp:true}, null, 2));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
