import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const root = path.resolve(process.argv[2] || 'docs');
const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const server = http.createServer((req, res) => { const file = req.url.split('?')[0] === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${decodeURIComponent(req.url.split('?')[0])}`); if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end(); res.writeHead(200, {'content-type':mime[path.extname(file)] || 'application/octet-stream'}); fs.createReadStream(file).pipe(res); });
const source = fs.readFileSync(path.join(root, 'smart-install.js'), 'utf8');
for (const text of ['beforeinstallprompt', 'deferredPrompt', 'userChoice', 'appinstalled', '立即安裝媽祖打卡', '享受完整的 App 體驗', 'package=com.android.chrome', 'S.browser_fallback_url', '建議首次使用前完成安裝']) assert.ok(source.includes(text), `missing ${text}`);
assert.ok(!source.includes('setInterval'), 'no install polling');
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const base = `http://localhost:${server.address().port}/`;
const { chromium } = playwright;
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });
async function pageFor(userAgent) { const context = await browser.newContext({viewport:{width:390,height:844}, userAgent}); const page = await context.newPage(); await page.goto(base, {waitUntil:'domcontentloaded'}); return {context,page}; }
function nativeEvent(outcome='accepted') { const event = new Event('beforeinstallprompt', {cancelable:true}); let prompts = 0; Object.defineProperties(event, { prompt:{value:async()=>{prompts++;}}, userChoice:{value:Promise.resolve({outcome})}, prompts:{get:()=>prompts} }); return event; }
try {
  const chromeUA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36';
  const samsungUA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 SamsungBrowser/24.0 Chrome/117.0 Mobile Safari/537.36';
  const chrome = await pageFor(chromeUA); await chrome.page.waitForTimeout(800);
  // Late native event updates both hero and an already-open welcome dialog.
  const late = await chrome.page.evaluateHandle(() => { const e = new Event('beforeinstallprompt', {cancelable:true}); let n=0; Object.defineProperties(e,{prompt:{value:async()=>{n++;}},userChoice:{value:Promise.resolve({outcome:'accepted'})}}); window.dispatchEvent(e); return n; });
  assert.equal(await chrome.page.locator('#install').textContent(), '立即安裝媽祖打卡');
  assert.equal(await chrome.page.locator('#smart-install-primary').textContent(), '立即安裝媽祖打卡');
  await chrome.page.locator('#smart-install-primary').click();
  await chrome.page.waitForFunction(() => document.querySelector('#smart-install-status')?.textContent.includes('已接受'));
  assert.equal(await chrome.page.locator('#install').textContent(), '＋ 安裝與使用說明', 'consumed event is not reusable');
  await chrome.context.close();

  const samsung = await pageFor(samsungUA); await samsung.page.waitForTimeout(800); await samsung.page.locator('#smart-install-close').click(); await samsung.page.locator('#install').click();
  await samsung.page.waitForSelector('#smart-install-dialog[open]');
  assert.equal(await samsung.page.locator('#smart-install-title').textContent(), '享受完整的 App 體驗');
  for (const id of ['smart-install-open-chrome','smart-install-chrome-store','smart-install-copy','smart-install-continue']) assert.equal(await samsung.page.locator(`#${id}`).count(), 1, `Samsung fallback ${id}`);
  assert.equal(await samsung.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'mobile no horizontal overflow');
  await samsung.page.getByText('暫不安裝，繼續使用網頁版', {exact:true}).click(); assert.equal(await samsung.page.locator('#smart-install-dialog').evaluate(d => d.open), false);
  await samsung.context.close();

  const ios = await pageFor('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'); await ios.page.waitForTimeout(800); await ios.page.locator('#smart-install-close').click(); await ios.page.locator('#install').click(); await ios.page.waitForSelector('.smart-install-visual'); assert.equal(await ios.page.locator('.smart-install-visual').getAttribute('src'), './images/install-guide-iphone.webp'); await ios.context.close();
  console.log(JSON.stringify({status:'PASS', simulated:['late-native-event','native-prompt-once','samsung-fallback','close','ios-unchanged'], realDevice:'NOT RUN'}, null, 2));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
