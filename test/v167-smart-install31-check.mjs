import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const root = path.resolve(process.argv[2] || 'docs');
const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const server = http.createServer((req, res) => {
  const file = req.url.split('?')[0] === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${decodeURIComponent(req.url.split('?')[0])}`);
  if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, {'content-type':mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const source = fs.readFileSync(path.join(root, 'smart-install.js'), 'utf8');
for (const text of ['beforeinstallprompt', 'deferredPrompt', 'userChoice', 'appinstalled', '立即安裝媽祖打卡', 'package=com.android.chrome', 'S.browser_fallback_url', 'GSA', 'INTENT_GUARD_MS', 'install-guide-android.svg', '操作示意，非實機截圖']) assert.ok(source.includes(text), `missing ${text}`);
assert.ok(!source.includes('setInterval'), 'no install polling');
assert.ok(fs.existsSync(path.join(root, 'images', 'install-guide-android.svg')), 'Android guide asset exists');
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const base = `http://localhost:${server.address().port}/`;
const { chromium } = playwright;
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });
const UAS = {
  chrome: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36',
  gsa: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36 GSA/15.0.0.0.arm64',
  samsung: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 SamsungBrowser/24.0 Chrome/117.0 Mobile Safari/537.36',
  line: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Version/4.0 Chrome/120.0 Mobile Safari/537.36 Line/14.3.1',
  facebook: 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Version/4.0 Chrome/120.0 Mobile Safari/537.36 [FB_IAB/FB4A]',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'
};
async function pageFor(userAgent, width = 390) {
  const context = await browser.newContext({viewport:{width,height:844}, userAgent});
  const page = await context.newPage();
  await page.goto(base, {waitUntil:'domcontentloaded'});
  await page.waitForTimeout(800);
  return {context,page};
}
async function dispatchNative(page, outcome = 'accepted') {
  await page.evaluate(value => {
    const event = new Event('beforeinstallprompt', {cancelable:true});
    Object.defineProperties(event, {prompt:{value:async()=>{}}, userChoice:{value:Promise.resolve({outcome:value})}});
    window.dispatchEvent(event);
  }, outcome);
}
try {
  // A valid native event always wins, even when the UA says Google Search App.
  const gsaNative = await pageFor(UAS.gsa); await gsaNative.page.locator('#smart-install-close').click();
  await dispatchNative(gsaNative.page);
  assert.equal(await gsaNative.page.locator('#install').textContent(), '立即安裝媽祖打卡');
  await gsaNative.page.locator('#install').click();
  await gsaNative.page.waitForFunction(() => document.querySelector('#smart-install-status')?.textContent.includes('已接受'));
  await gsaNative.context.close();

  // GSA without native capability receives Chrome-open fallback, not the unusable menu-only guide.
  const gsa = await pageFor(UAS.gsa); await gsa.page.locator('#smart-install-close').click(); await gsa.page.locator('#install').click();
  assert.equal(await gsa.page.locator('#smart-install-title').textContent(), '享受完整的 App 體驗');
  for (const id of ['smart-install-open-chrome','smart-install-chrome-store','smart-install-copy','smart-install-show-steps','smart-install-continue']) assert.equal(await gsa.page.locator(`#${id}`).count(), 1, `GSA fallback ${id}`);
  await gsa.page.locator('#smart-install-show-steps').click();
  await gsa.page.waitForSelector('img[src="./images/install-guide-android.svg"]');
  assert.match(await gsa.page.locator('#smart-install-body').textContent(), /操作示意，非實機截圖/);
  await gsa.context.close();

  // Chrome without an event gets the manual guide, and a dismissed native prompt also falls back there.
  const chrome = await pageFor(UAS.chrome); await chrome.page.locator('#smart-install-close').click(); await chrome.page.locator('#install').click();
  assert.equal(await chrome.page.locator('#smart-install-title').textContent(), 'Android 安裝方式');
  assert.equal(await chrome.page.locator('#smart-install-open-chrome').count(), 1);
  await chrome.page.locator('#smart-install-close').click(); await dispatchNative(chrome.page, 'dismissed'); await chrome.page.locator('#install').click();
  await chrome.page.waitForFunction(() => document.querySelector('#smart-install-title')?.textContent === 'Android 安裝方式');
  await chrome.context.close();

  for (const [name, ua] of Object.entries({samsung:UAS.samsung,line:UAS.line,facebook:UAS.facebook})) {
    const test = await pageFor(ua); await test.page.locator('#smart-install-close').click(); await test.page.locator('#install').click();
    assert.equal(await test.page.locator('#smart-install-title').textContent(), '享受完整的 App 體驗', `${name} fallback`);
    await test.context.close();
  }

  const ios = await pageFor(UAS.ios); await ios.page.locator('#smart-install-close').click(); await ios.page.locator('#install').click();
  await ios.page.waitForSelector('img[src="./images/install-guide-iphone.webp"]'); await ios.context.close();

  const installed = await pageFor(UAS.chrome); await installed.page.locator('#smart-install-close').click(); await installed.page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  assert.equal(await installed.page.locator('#install').isHidden(), true, 'appinstalled hides promotion'); await installed.context.close();

  const offline = await pageFor(UAS.chrome); await offline.page.evaluate(() => navigator.serviceWorker.ready);
  await offline.page.waitForFunction(() => caches.keys().then(keys => keys.some(key => key === 'mazu-checkin-v64')));
  assert.equal(await offline.page.evaluate(() => caches.match('./images/install-guide-android.svg').then(Boolean)), true, 'Android guide precached');
  await offline.context.setOffline(true); await offline.page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await offline.page.locator('#install').count(), 1, 'offline app reloads'); await offline.context.close();

  for (const width of [320,360,375,390,412,430]) {
    const test = await pageFor(UAS.gsa, width); await test.page.locator('#smart-install-close').click(); await test.page.locator('#install').click(); await test.page.locator('#smart-install-show-steps').click();
    assert.equal(await test.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `no horizontal overflow ${width}`);
    assert.equal(await test.page.locator('.smart-install-card').evaluate(node => getComputedStyle(node).overflowY), 'auto', `scrollable dialog ${width}`);
    assert.ok(await test.page.locator('#smart-install-open-chrome').evaluate(node => node.getBoundingClientRect().height) >= 48, `touch target ${width}`);
    if (width === 320) await test.page.screenshot({path:path.join(process.env.TEMP || '.', 'mazu-v167-android-guide-320.png'), fullPage:false});
    await test.context.close();
  }
  console.log(JSON.stringify({status:'SIMULATED PASS', cases:['GSA-native-event-priority','GSA-fallback','Chrome-manual-fallback','native-cancel','Samsung-LINE-Facebook-fallback','iPhone-unchanged','appinstalled','offline-precache','320-430-layout'], realDevice:'NOT RUN'}, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
