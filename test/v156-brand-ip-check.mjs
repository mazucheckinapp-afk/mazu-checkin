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

assert.equal(version.version, '1.5.6-brand.7');
assert.equal(version.cacheVersion, 'mazu-checkin-v45-seo-local');
assert.equal(manifest.name, '媽祖智慧打卡');
assert.equal(manifest.short_name, '媽祖打卡');
assert.equal(manifest.id, './'); assert.equal(manifest.scope, './'); assert.equal(manifest.start_url, './');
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
assert.match(sw, /const CACHE = 'mazu-checkin-v45-seo-local';/);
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
  await page.locator('[data-panel="stamps"]').click();
  const image = page.locator('img[src="./images/stamps/temple_01.webp"]').first();
  await image.waitFor();
  assert.equal(await image.evaluate(node => node.complete && node.naturalWidth === 1024 && node.naturalHeight === 1024), true, 'temple_01 image does not render at 1024 square');
  await image.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v156-brand-stamp-final.png' });
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS V1.5.6 brand/IP candidate: manifest, 34 protected hashes, cache and temple_01 render');
} finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
