import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const { chromium } = playwright;
const root = path.resolve(process.argv[2] || 'docs');
const repo = path.resolve(root, '..');
const baseline = '5a286118d1eb3ba61a10359c0055a2a73da95b1a';
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
const stamps = JSON.parse(fs.readFileSync(path.join(root, 'images/stamps/stamp-manifest.json'), 'utf8'));

assert.equal(version.version, '1.5.11');
assert.equal(version.cacheVersion, 'mazu-checkin-v51');
assert.equal(manifest.name, '媽祖智慧打卡');
assert.equal(manifest.short_name, '媽祖打卡');
assert.equal(manifest.id, './'); assert.equal(manifest.scope, './'); assert.equal(manifest.start_url, './');
assert.equal(manifest.icons[0].src, './icons/mazu-external-192.png');
assert.equal(manifest.icons[1].src, './icons/mazu-external-512.png');
assert.equal(Object.keys(stamps.stamps).length, 35);
assert.equal(stamps.stamps.temple_01.asset, './images/stamps/temple_01.webp');
assert.equal(hash(path.join(root, 'images/stamps/temple_01.webp')), '36A1F12F696C927B46B5404CE772B902C4AECA1DC74C9AB5B5DEEEA58BA2A0F0');
for (let number = 2; number <= 35; number += 1) {
  const name = `temple_${String(number).padStart(2, '0')}.webp`;
  const current = hash(path.join(root, 'images/stamps', name));
  const original = crypto.createHash('sha256').update(execFileSync('git', ['show', `${baseline}:docs/images/stamps/${name}`], { cwd: repo })).digest('hex').toUpperCase();
  assert.equal(current, original, `${name} changed unexpectedly`);
}
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
assert.match(sw, /const CACHE = 'mazu-checkin-v51';/);
assert.match(sw, /'\.\/research-survey\.js'/);
assert.match(sw, /'\.\/assets\/nav-memorial-stamp\.svg'/);
for (const icon of ['mazu-external-192.png', 'mazu-external-512.png', 'mazu-maskable-192.png', 'mazu-maskable-512.png', 'apple-touch-icon.png', 'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png']) assert.ok(sw.includes(`'./icons/${icon}'`), `Missing icon in pre-cache: ${icon}`);
assert.match(sw, /'\.\/images\/stamps\/temple_01\.webp'/);
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const expected of ['<html lang="zh-Hant-TW">', '<title>媽祖智慧打卡｜宮廟文化巡禮</title>', 'name="description" content="國立佳冬高農學生專題，探索大甲媽祖遶境沿線及周邊35間宮廟，透過智慧定位、拍照打卡、電子印章與數位巡禮護照，紀錄平日文化巡禮足跡。非廟方官方服務。"', 'rel="canonical" href="https://mazucheckinapp-afk.github.io/mazu-checkin/"', 'og:title" content="媽祖智慧打卡｜宮廟文化巡禮"', 'og:url" content="https://mazucheckinapp-afk.github.io/mazu-checkin/"', 'og:image" content="https://mazucheckinapp-afk.github.io/mazu-checkin/images/passport-cover-mazu-q.webp"', 'apple-mobile-web-app-title" content="媽祖打卡"']) assert.ok(index.includes(expected), `Missing ${expected}`);
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]), ['https://mazucheckinapp-afk.github.io/mazu-checkin/']);
for (const forbidden of ['大甲媽祖智慧打卡', '大甲媽祖・遶境智慧打卡']) assert.equal(index.includes(forbidden), false, `Legacy product name remains in index: ${forbidden}`);
const passport = fs.readFileSync(path.join(root, 'passport.js'), 'utf8');
assert.ok(passport.includes('媽祖智慧打卡巡禮完成紀念證書'));
assert.equal(passport.includes('大甲媽祖遶境 GPS 智慧打卡'), false, 'Legacy product name remains in certificate output');
const survey = fs.readFileSync(path.join(root, 'research-survey.js'), 'utf8');
assert.match(survey, /const RESEARCH_SURVEY_ENABLED = true;/);
assert.match(survey, /https:\/\/forms\.gle\/U2iLqfakTnW4B3Pb6/);
assert.match(survey, /mazu_research_survey_invitation_shown_v1/);
const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const server = http.createServer((req,res) => { const pathname=decodeURIComponent(req.url.split('?')[0]); const file=pathname==='/'?path.join(root,'index.html'):path.resolve(root,`.${pathname}`); if(!file.startsWith(`${root}${path.sep}`)||!fs.existsSync(file)) return res.writeHead(404).end(); res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'}); fs.createReadStream(file).pipe(res); });
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });
try {
  const context = await browser.newContext({ viewport:{width:390,height:844} });
  const page = await context.newPage(); const errors=[]; page.on('pageerror', error=>errors.push(error.message));
  await page.addInitScript(() => { const point={coords:{latitude:24.345222,longitude:120.623583,accuracy:8},timestamp:Date.now()}; navigator.geolocation.getCurrentPosition=ok=>queueMicrotask(()=>ok(point)); navigator.geolocation.watchPosition=ok=>{queueMicrotask(()=>ok(point));return 1;}; navigator.geolocation.clearWatch=()=>{}; });
  await page.goto(`http://localhost:${server.address().port}/`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => Boolean(window.mazuPilgrimage?.getState?.().journey));
  await page.waitForSelector('[data-panel="stamps"] .nav-memorial-icon', {state:'attached'});
  const navStamp = page.locator('[data-panel="stamps"] .nav-memorial-icon');
  assert.equal(await navStamp.getAttribute('src'), './assets/nav-memorial-stamp.svg');
  assert.equal(await navStamp.getAttribute('alt'), '');
  const navStampMetrics = await navStamp.evaluate(image => ({ complete:image.complete, naturalWidth:image.naturalWidth, naturalHeight:image.naturalHeight, clientWidth:image.clientWidth, clientHeight:image.clientHeight }));
  assert.equal(navStampMetrics.complete && navStampMetrics.naturalWidth > 0 && navStampMetrics.naturalHeight > 0 && navStampMetrics.clientWidth === 24 && navStampMetrics.clientHeight === 24, true, 'Memorial navigation SVG does not render at 24px');
  await page.waitForSelector('[data-panel="assistant"]');
  const navLayout = await page.evaluate(() => [...document.querySelectorAll('.bottom button')].map(button => {
    const text = [...button.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    const range = document.createRange(); range.selectNodeContents(text);
    const icon = button.querySelector('span,img');
    const buttonRect = button.getBoundingClientRect(), iconRect = icon.getBoundingClientRect(), textRect = range.getBoundingClientRect();
    return { panel:button.dataset.panel, buttonTop:buttonRect.top, buttonHeight:buttonRect.height, iconTop:iconRect.top, iconHeight:iconRect.height, textTop:textRect.top, textHeight:textRect.height };
  }));
  assert.equal(navLayout.length, 5, 'Expected five navigation items');
  const tolerance = values => Math.max(...values) - Math.min(...values) <= 1;
  assert.equal(tolerance(navLayout.map(item => item.iconTop)), true, 'Navigation icon vertical centers are misaligned');
  assert.equal(tolerance(navLayout.map(item => item.textTop)), true, 'Navigation text baselines are misaligned');
  assert.equal(tolerance(navLayout.map(item => item.textHeight)), true, 'Navigation text line heights are inconsistent');
  assert.ok(navLayout.every(item => item.iconHeight === 24), 'Navigation icon containers must be 24px high');
  for (const width of [320, 375, 390, 414, 430]) {
    await page.setViewportSize({width, height:844});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Navigation overflows at ${width}px`);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.bottom button')].every(button => button.scrollWidth <= button.clientWidth)), true, `Navigation text overflows at ${width}px`);
  }
  await page.setViewportSize({width:390, height:844});
  for (const panel of ['explore', 'assistant', 'records', 'stamps', 'guide']) await page.locator(`[data-panel="${panel}"]`).click();
  await page.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v1511-nav-after.png', fullPage:false });
  await page.setViewportSize({width:1280, height:900});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Desktop navigation overflows');
  await page.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v1511-nav-desktop.png', fullPage:false });
  await page.locator('[data-panel="guide"]').click();
  await page.locator('[data-info="guide"]').click();
  const guide = page.locator('#infoBody');
  const expectedGuide = '當您距離宮廟 50 公尺以內，且 GPS 定位精度符合要求時，即可進行拍照打卡。您可以現場拍攝或從相簿選取一至兩張照片，並自由填寫最多 1,000 字的巡禮心得，確認後即可完成打卡並獲得專屬電子紀念章。';
  const expectedAccuracy = '為確保打卡位置的準確性，系統將使用 30 秒內的有效定位資料，且 GPS 水平定位精度須在 30 公尺以內。';
  assert.equal(await guide.textContent(), `開始巡禮可從「宮廟探索」搜尋站點、查看地圖導航；需要時請點選「取得定位」查看目前位置。開始巡禮後，僅在頁面保持前景時，進入宮廟 300 公尺內會顯示提醒。拍照打卡${expectedGuide}${expectedAccuracy}資料保存打卡紀錄、照片與印章僅保存在目前裝置的瀏覽器中；清除網站資料或更換裝置後可能無法保留。`);
  for (const width of [320, 360, 375, 390, 430]) {
    await page.setViewportSize({ width, height:844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Guide overflows at ${width}px`);
    await page.screenshot({ path:`C:/Users/MiracleMind_Admin/.codex/test36-runner/v157-guide-${width}px.png`, fullPage:true });
  }
  await page.locator('#infoClose').click();
  await page.locator('[data-info="survey"]').click();
  assert.equal(await page.locator('#infoTitle').textContent(), '使用者滿意度與使用體驗問卷');
  assert.equal(await page.locator('#infoBody').textContent().then(value => value.includes('本系統不會自動傳送您的 GPS 座標、照片、打卡紀錄或其他本機資料至問卷。')), true, 'Survey privacy reminder missing');
  await page.locator('#infoClose').click();
  await page.locator('[data-panel="stamps"]').click();
  const image = page.locator('img[src="./images/stamps/temple_01.webp"]').first();
  await image.waitFor();
  assert.equal(await image.evaluate(node => node.complete && node.naturalWidth === 1024 && node.naturalHeight === 1024), true, 'temple_01 image does not render at 1024 square');
  await image.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v156-brand-stamp-final.png' });
  assert.deepEqual(errors, []);
  await context.close();
  console.log(`PASS V1.5.11: aligned 24px navigation containers ${JSON.stringify(navLayout)}, survey configuration, external icons, manifest, 34 protected hashes, cache and temple_01 render`);
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
