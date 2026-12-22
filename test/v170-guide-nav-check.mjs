import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const require = createRequire(import.meta.url);
const achievements = require('../docs/achievement-engine.js');
const formalTemples = Array.from({ length: 35 }, (_, index) => ({ id: `temple_${String(index + 1).padStart(2, '0')}` }));
const record = id => ({ id, verified: true });
const sevenCore = achievements.CORE.map(item => record(item.id));
assert.deepEqual(achievements.calculate(formalTemples, sevenCore).achievements.map(item => item.unlocked), [true, false, false], '7-station achievement independence');
assert.deepEqual(achievements.calculate(formalTemples, Array.from({ length: 21 }, (_, index) => record(`temple_${String(index + 1).padStart(2, '0')}`))).achievements.map(item => item.unlocked), [false, true, false], '21-station achievement independence');
assert.deepEqual(achievements.calculate(formalTemples, formalTemples.map(item => record(item.id))).achievements.map(item => item.unlocked), [true, true, true], '35-station achievement independence');
assert.equal(achievements.calculate(formalTemples, [record('temple_01'), record('temple_01'), { id: 'experience', verified: true }]).formalDone, 1, 'duplicates or experience must not count');

const root = path.resolve('docs');
const artifacts = path.resolve('test/artifacts/v172-guide-nav');
fs.mkdirSync(artifacts, { recursive: true });
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((request, response) => {
  const pathname = request.url.split('?')[0];
  const file = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${decodeURIComponent(pathname)}`);
  if (!file.startsWith(root) || !fs.existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(response);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/`;
const { chromium } = playwright;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const width of [320, 390, 430, 1280, 1440, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: 844 } });
    await context.grantPermissions(['geolocation'], { origin: base });
    await context.setGeolocation({ latitude: 24.345222, longitude: 120.623583, accuracy: 10 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base, { waitUntil: 'networkidle' });
    const duplicateIds = await page.evaluate(() => [...document.querySelectorAll('[id]')].map(node => node.id).filter((id, index, ids) => ids.indexOf(id) !== index));
    assert.deepEqual(duplicateIds, [], `no duplicate ids at ${width}: ${duplicateIds.join(', ')}`);
    if (width === 390) {
      await page.screenshot({ path: path.join(artifacts, 'home-390.png'), fullPage: true });
    }
    if (width === 1440) {
      await page.screenshot({ path: path.join(artifacts, 'home-1440.png'), fullPage: true });
    }
    if (width >= 1280) {
      const homeLayout = await page.locator('.home-hero, .home-primary, .home-cards, .home-experience').evaluateAll(nodes => nodes.map(node => {
        const box = node.getBoundingClientRect(); return { left: box.left, right: box.right };
      }));
      assert.ok(homeLayout.every(box => Math.abs(box.left - homeLayout[0].left) <= 1 && Math.abs(box.right - homeLayout[0].right) <= 1), `desktop home edges at ${width}: ${JSON.stringify(homeLayout)}`);
      const cards = await page.locator('.home-cards > .home-card:not(.home-experience)').evaluateAll(nodes => nodes.map(node => { const box = node.getBoundingClientRect(); return [box.width, box.height]; }));
      assert.ok(cards.every(([cardWidth, cardHeight]) => Math.abs(cardWidth - cards[0][0]) <= 1 && Math.abs(cardHeight - cards[0][1]) <= 1), `equal desktop cards at ${width}: ${JSON.stringify(cards)}`);
    }
    await page.locator('.bottom [data-panel="stamps"]').click();
    await page.waitForSelector('#achievementCard');
    assert.equal(await page.locator('#achievementCard').count(), 1, `one achievement card at ${width}`);
    assert.equal(await page.locator('#achievementCard .achievement-summary').count(), 3, `three achievements at ${width}`);
    if (width === 390) {
      await page.screenshot({ path: path.join(artifacts, 'stamps-achievements-390.png'), fullPage: true });
    }
    await page.locator('[data-achievement-toggle]').click();
    assert.equal(await page.locator('#achievementCard .achievement-detail-card').count(), 3, `three achievement details at ${width}`);
    await page.locator('[data-achievement-info]').click();
    assert.equal(await page.locator('dialog.achievement-info[open]').count(), 1, `achievement info dialog at ${width}`);
    await page.locator('dialog.achievement-info [data-ack]').click();
    assert.equal(await page.locator('#install').evaluate(node => !node.hidden), true, `Smart Install entry enabled at ${width}`);
    await page.locator('.bottom [data-panel="home"]').click();
    assert.equal(await page.locator('#install').isVisible(), true, `Smart Install entry visible at ${width}`);
    await page.locator('[data-panel="guide"]').click();
    assert.equal(await page.locator('#smart-install-guide').isVisible(), true, `Smart Install guide visible at ${width}`);
    assert.equal(await page.locator('#mobileUseCard').textContent().then(text => text.includes('建議使用 Google Chrome 開啟本站')), true, `Android guide enhancement at ${width}`);
    await page.locator('.bottom [data-panel="home"]').click();
    await page.locator('[data-panel="guide"]').click();
    await page.waitForSelector('#guide.panel.active .audio-settings');
    const order = await page.locator('#guide > .panel-head, #guide > .audio-settings, #guide > .service-section').evaluateAll(nodes => nodes.map(node => node.classList.contains('panel-head') ? 'guide' : node.classList.contains('audio-settings') ? 'audio' : node.querySelector('h3')?.id === 'dataCareTitle' ? 'backup' : node.querySelector('h3')?.id === 'mobileUseTitle' ? 'mobile' : 'service'));
    assert.deepEqual(order, ['guide', 'audio', 'backup', 'mobile', 'service'], `guide order at ${width}`);
    const nav = await page.locator('.bottom button').evaluateAll(nodes => nodes.map(node => ({
      panel: node.dataset.panel,
      icon: node.querySelector('img, svg')?.tagName || '',
      width: node.querySelector('img, span')?.getBoundingClientRect().width || 0,
      height: node.querySelector('img, span')?.getBoundingClientRect().height || 0,
      active: node.classList.contains('active'),
    })));
    assert.equal(nav[0].icon, 'IMG', `flag image at ${width}`);
    assert.equal(nav[2].icon, 'IMG', `compass SVG image at ${width}`);
    assert.ok(nav.every(item => Math.round(item.width) === 24 && Math.round(item.height) === 24), `24px nav icons at ${width}: ${JSON.stringify(nav)}`);
    await page.locator('.bottom [data-panel="assistant"]').click();
    assert.equal(await page.locator('.bottom [data-panel="assistant"]').evaluate(node => node.classList.contains('active')), true, `assistant selection at ${width}`);
    await page.waitForSelector('#assistantRoot .assistant-card');
    assert.equal(await page.locator('#assistantRoot').textContent().then(text => text.includes('尚未開始巡禮') && text.includes('等待有效定位')), true, `assistant waiting state at ${width}`);
    assert.equal(await page.locator('#assistantRoot [data-assistant-start]').count(), 1, `assistant start control at ${width}`);
    if (width === 390) {
      await page.locator('#assistantRoot [data-assistant-start]').click();
      await page.waitForFunction(() => document.getElementById('assistantRoot')?.textContent?.includes('GPS：水平精度'));
      const assistantText = await page.locator('#assistantRoot').textContent();
      assert.equal(assistantText.includes('目的地與距離') && assistantText.includes('最近三間宮廟') && assistantText.includes('今日與累積成果'), true, 'assistant full render after valid GPS');
      assert.equal(await page.locator('#assistantRoot .trend-icon svg').count(), 1, 'assistant distance trend SVG');
      await page.screenshot({ path: path.join(artifacts, 'assistant-390.png'), fullPage: true });
    }
    await page.locator('.bottom [data-panel="home"]').click();
    assert.equal(await page.locator('.bottom [data-panel="home"]').evaluate(node => node.classList.contains('active')), true, `home selection at ${width}`);
    const overflow = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, offenders: [...document.querySelectorAll('*')].filter(node => node.getBoundingClientRect().right > innerWidth + 1 || node.getBoundingClientRect().left < -1).slice(0, 8).map(node => ({tag:`${node.tagName}.${node.className}`, rect:[node.getBoundingClientRect().left,node.getBoundingClientRect().right], html:node.outerHTML.slice(0,120)})) }));
    assert.equal(overflow.scrollWidth <= overflow.width, true, `no horizontal overflow at ${width}: ${JSON.stringify(overflow)}`);
    assert.deepEqual(errors, [], `no page errors at ${width}`);
    if (width === 390) {
      await page.locator('[data-panel="guide"]').click();
      await page.screenshot({ path: path.join(artifacts, 'guide-390.png'), fullPage: true });
      await page.evaluate(() => {
        const preview = document.createElement('aside');
        preview.id = 'candidateIconPreview';
        preview.innerHTML = `<img src="./images/flag.jpg" alt="朝聖旗幟"><span class="nav-compass"><svg viewBox="0 0 24 24" aria-label="指南針"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 4.5v1.8M12 17.7v1.8M4.5 12h1.8M17.7 12h1.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="m14.9 8.1-1.6 4-4.2 1.8 1.7-4.1 4.2-1.7Z" fill="currentColor"/><circle cx="12" cy="12" r="1.15" fill="#fffefa" stroke="currentColor" stroke-width="1.1"/></svg></span>`;
        preview.style.cssText = 'position:fixed;inset:0;z-index:100;background:#fff8ed;display:flex;align-items:center;justify-content:center;gap:54px;color:#9b443d';
        preview.querySelectorAll('img,span').forEach(node => { node.style.width = '120px'; node.style.height = '120px'; node.style.objectFit = 'contain'; });
        preview.querySelector('svg').style.cssText = 'width:120px;height:120px;display:block';
        document.body.append(preview);
      });
      await page.screenshot({ path: path.join(artifacts, 'nav-icons-preview.png') });
      await page.evaluate(() => document.getElementById('candidateIconPreview')?.remove());
      await page.locator('.bottom [data-panel="assistant"]').click();
      await page.screenshot({ path: path.join(artifacts, 'bottom-nav-assistant-390.png') });
    }
    await context.close();
  }
  const installedContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await installedContext.addInitScript(() => {
    window.matchMedia = query => ({ matches: query === '(display-mode: standalone)', media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  });
  const installedPage = await installedContext.newPage();
  await installedPage.goto(base, { waitUntil: 'networkidle' });
  assert.equal(await installedPage.locator('#install').isVisible(), true, 'installed App retains the home guide card');
  assert.equal((await installedPage.locator('#install').textContent()).includes('朝聖問卷'), true, 'installed App card copy');
  await installedPage.locator('#install').click();
  await installedPage.waitForSelector('#pilgrimageSurveyDialog[open]');
  assert.equal(await installedPage.locator('#pilgrimageSurveyDialog').evaluate(node => node.scrollHeight >= node.clientHeight), true, 'survey dialog supports scrolling');
  assert.equal(Math.round(await installedPage.locator('#pilgrimageSurveyClose').evaluate(node => node.getBoundingClientRect().width)), 40, 'survey dialog top close control');
  assert.equal(await installedPage.locator('#pilgrimageSurveyDialog a').getAttribute('href'), 'https://docs.google.com/forms/d/e/1FAIpQLScY0vXvS4Zj0bBFa2t8n8nru18t4JxNfGX9WfZKC6t6lojq1g/viewform?usp=header', 'pre-use survey link');
  await installedPage.screenshot({ path: path.join(artifacts, 'survey-390.png'), fullPage: false });
  await installedPage.locator('#pilgrimageSurveyAcknowledge').click();
  assert.equal(await installedPage.locator('#home.panel.active').count(), 1, 'survey closes back to home');
  await installedContext.close();
  console.log(JSON.stringify({ status: 'PASS', widths: [320, 390, 430, 1280, 1440, 1920], checks: ['desktop-home-shared-edges','desktop-four-equal-cards','achievement-render','achievement-expand-info','achievement-7-21-35-independence','experience-excluded','smart-install-entry-and-guide','standalone-survey-card-and-dialog','android-guide-enhancement','guide-order','existing-flag-reuse','24px-icon-alignment','assistant-waiting-state','assistant-valid-gps-full-render','assistant-distance-trend','no-duplicate-ids','active-nav-states','no-horizontal-overflow','no-page-errors'] }, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
