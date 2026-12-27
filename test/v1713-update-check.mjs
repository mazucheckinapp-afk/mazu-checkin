import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const root = path.resolve('docs');
let variant = 'current';
function content(name) {
  if (variant === 'old') return fs.readFileSync(path.join('D:/mazu-v1712-candidate/docs', name));
  let data = fs.readFileSync(path.join(root, name));
  if (variant === 'same' && name === 'sw.js') return Buffer.concat([data, Buffer.from('\n// Same version, different worker bytes.\n')]);
  if (variant !== 'new') return data;
  if (name === 'version.json') {
    const v = JSON.parse(data); v.version = '1.7.14-test'; v.cacheVersion = 'mazu-checkin-v84-test'; return Buffer.from(JSON.stringify(v));
  }
  if (name === 'index.html' || name === 'update-manager.js') return Buffer.from(data.toString().replaceAll('1.7.13-candidate', '1.7.14-test').replaceAll('mazu-checkin-v83-candidate', 'mazu-checkin-v84-test'));
  if (name === 'sw.js') {
    let text = data.toString().replaceAll('1.7.13-candidate', '1.7.14-test').replaceAll('mazu-checkin-v83-candidate', 'mazu-checkin-v84-test');
    const hashes = {};
    for (const f of ['index.html', 'update-manager.js', 'pilgrimage.js', 'journey.css']) hashes['./' + f] = crypto.createHash('sha256').update(content(f).toString().replace(/\r\n/g, '\n')).digest('hex');
    return Buffer.from(text.replace(/const CORE_HASHES = .*?;/, 'const CORE_HASHES = ' + JSON.stringify(hashes) + ';'));
  }
  return data;
}
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '') || 'index.html';
  if (name.includes('..') || !fs.existsSync(path.join(root, name))) return res.writeHead(404).end();
  res.writeHead(200, {'content-type': ({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(name)] || 'application/octet-stream', 'cache-control':'no-store'});
  res.end(content(name));
});
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const base = `http://localhost:${server.address().port}/`;
const browser = await playwright.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
try {
  for (const platform of ['Android', 'iPhone']) {
    variant = 'current';
    const context = await browser.newContext({viewport:{width:390,height:844}, hasTouch:true, isMobile:true, userAgent: platform === 'Android' ? 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'});
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('mazu-smart-install-v2-dismissed', '1'));
    await page.goto(base);
    await page.waitForFunction(() => navigator.serviceWorker.controller && window.mazuUpdate?.getState().status === '目前已是最新版本' && window.mazuJourneys);
    await page.evaluate(async () => { const j=await mazuJourneys.active(); await mazuJourneys.saveVisit(j,{id:'temple_01',verified:true,time:'2026-12-25T00:00:00Z',reflection:'保留心得',photos:[new Blob(['保留照片'],{type:'image/jpeg'})]}); localStorage.setItem('mazu-experience-stamp-v1',JSON.stringify({awarded:true})); localStorage.setItem('mazu-achievements-v160-notified',JSON.stringify(['classic'])); });
    for (let i=0; i<4; i++) { await page.mouse.wheel(0,600); await page.mouse.wheel(0,-600); }
    await page.reload();
    await page.waitForFunction(() => window.mazuUpdate?.getState().status === '目前已是最新版本');
    assert.equal(await page.locator('#updateModal[open]').count(), 0);
    variant = 'same';
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).waiting));
    await page.evaluate(() => mazuUpdate.checkForUpdate({manual:true}));
    await page.waitForFunction(() => !mazuUpdate.getState().checkInProgress && ['目前已是最新版本','發現新版本'].includes(mazuUpdate.getState().status));
    assert.equal(await page.locator('#updateModal[open]').count(), 0);
    assert.equal(await page.evaluate(() => mazuUpdate.getState().waitReady), false);
    assert.equal(await page.evaluate(() => mazuUpdate.getState().status), '目前已是最新版本');
    variant = 'new';
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await page.waitForSelector('#updateModal[open]', {timeout:30000});
    await page.locator('#updateModal [data-later-update]').click();
    await page.reload();
    await page.waitForFunction(() => mazuUpdate.getState().waitReady);
    await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); });
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('#updateModal[open]').count(), 0);
    await page.evaluate(() => { document.getElementById('infoBody').innerHTML=mazuUpdate.aboutHtml(); document.getElementById('infoModal').showModal(); });
    assert.equal(await page.locator('[data-about-apply]').isVisible(), true);
    await page.locator('[data-about-apply]').click();
    await page.waitForFunction(() => document.querySelector('meta[name=mazu-build-version]')?.content === '1.7.14-test', {timeout:30000});
    await page.waitForFunction(() => mazuUpdate.getState().status === '目前已是最新版本', {timeout:30000});
    assert.equal(await page.locator('#updateModal[open]').count(), 0);
    const data = await page.evaluate(async () => { const j=await mazuJourneys.active(), v=(await mazuJourneys.visits(j.id)).find(x=>x.id==='temple_01'); return {reflection:v.reflection, photo:await v.photos[0].text(), verified:v.verified, stamp:JSON.parse(localStorage.getItem('mazu-experience-stamp-v1')).awarded, achievement:JSON.parse(localStorage.getItem('mazu-achievements-v160-notified')).includes('classic')}; });
    assert.deepEqual(data, {reflection:'保留心得',photo:'保留照片',verified:true,stamp:true,achievement:true});
    console.log(`PASS ${platform} emulation: refresh, same-version waiting, new version, defer/reload, manual apply and data`);
    await context.close();
  }
  variant = 'old';
  const context = await browser.newContext({viewport:{width:390,height:844}});
  const page = await context.newPage();
  await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem('mazu-smart-install-v2-dismissed', '1'));
  await page.goto(base);
  await page.waitForFunction(() => navigator.serviceWorker.controller && window.mazuJourneys && mazuUpdate.getState().status === '目前已是最新版本');
  await page.evaluate(async () => { const j=await mazuJourneys.active(); await mazuJourneys.saveVisit(j,{id:'temple_01',verified:true,time:'2026-12-25T00:00:00Z',reflection:'舊版心得',photos:[new Blob(['舊版照片'],{type:'image/jpeg'})]}); localStorage.setItem('mazu-experience-stamp-v1',JSON.stringify({awarded:true})); });
  variant = 'current';
  await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
  await page.waitForSelector('#updateModal[open]', {timeout:30000});
  await page.locator('#updateModal [data-apply-update]').click();
  await page.waitForFunction(() => document.querySelector('meta[name=mazu-build-version]')?.content === '1.7.13-candidate', {timeout:30000});
  await page.waitForFunction(() => mazuUpdate.getState().status === '目前已是最新版本', {timeout:30000});
  const oldData = await page.evaluate(async () => {const j=await mazuJourneys.active(), v=(await mazuJourneys.visits(j.id)).find(x=>x.id==='temple_01');return {reflection:v.reflection,photo:await v.photos[0].text(),verified:v.verified,stamp:JSON.parse(localStorage.getItem('mazu-experience-stamp-v1')).awarded};});
  assert.deepEqual(oldData, {reflection:'舊版心得',photo:'舊版照片',verified:true,stamp:true});
  console.log('PASS isolated V1.7.12 to candidate update and data retention');
  await context.close();
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
