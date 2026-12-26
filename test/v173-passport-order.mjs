import assert from 'node:assert/strict';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';
const { chromium } = playwright;

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const [name, width] of [['mobile', 390], ['desktop', 1440]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto('http://localhost:4177', { waitUntil: 'networkidle' });
    await page.locator('.bottom [data-panel=stamps]').click();
    await page.waitForSelector('#journeyPanel .journey-history');
    const selectors = ['.passport-zone-cover', '.passport-zone-stats', '#experienceCollection', '#achievementCard', '#stampCards', '#passportDetails', '#journeyPanel'];
    const boxes = [];
    for (const selector of selectors) { const box = await page.locator(selector).boundingBox(); assert.ok(box, selector); boxes.push(box); }
    for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i].y >= boxes[i - 1].y + boxes[i - 1].height - 1, selectors[i]);
    assert.equal(await page.locator('#stampCards .stamp-card').count(), 35);
    assert.equal(new Set(await page.locator('.passport-stat').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top))).size, 1);
    await page.screenshot({ path: `C:/Users/MiracleMind_Admin/.codex/test36-runner/v173-corrected-${name}.png`, fullPage: true });
    await page.locator('[data-passport-filter=earned]').click();
    assert.equal(await page.locator('#stampCards .stamp-card').count(), 0);
    await page.locator('[data-passport-filter=all]').click();
    assert.equal(await page.locator('#stampCards .stamp-card').count(), 35);
    assert.equal(await page.locator('[data-passport-filter=all]').count(), 1);
    console.log(`${name}: order, 35 stamps, horizontal stats and filters PASS`);
    await context.close();
  }
} finally { await browser.close(); }
