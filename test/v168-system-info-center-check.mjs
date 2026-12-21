import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const root = path.resolve(process.argv[2] || 'docs');
const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const file = url === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${decodeURIComponent(url)}`);
  if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, {'content-type': mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
assert.match(html, /\.service-link\{[^}]*align-items:center;justify-content:center;[^}]*text-align:center;/, 'service-link has dedicated centering rules');
assert.equal(version.version, '1.6.8');
assert.equal(version.cacheVersion, 'mazu-checkin-v65');
assert.ok(sw.includes("const CACHE = 'mazu-checkin-v65'"));
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const base = `http://localhost:${server.address().port}/`;
const { chromium } = playwright;
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
try {
  for (const width of [320, 360, 375, 390, 412, 430]) {
    const context = await browser.newContext({viewport:{width,height:844}});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base, {waitUntil:'domcontentloaded'});
    await page.locator('[data-panel="guide"]').click();
    await page.waitForSelector('#guide.panel.active .service-link');
    assert.equal(await page.locator('#guide .service-grid').evaluate(node => getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length), 3, `three columns at ${width}`);
    const result = await page.locator('#guide .service-link').evaluateAll(nodes => nodes.map(node => {
      const style = getComputedStyle(node);
      const label = node.querySelector('span:last-child');
      return {display:style.display, alignItems:style.alignItems, justifyContent:style.justifyContent, textAlign:style.textAlign, width:node.getBoundingClientRect().width, height:node.getBoundingClientRect().height, labelFits:label.scrollWidth <= label.clientWidth};
    }));
    assert.equal(result.length, 6, `six service buttons at ${width}`);
    for (const item of result) {
      assert.equal(item.display, 'flex'); assert.equal(item.alignItems, 'center'); assert.equal(item.justifyContent, 'center'); assert.equal(item.textAlign, 'center'); assert.ok(item.width > 0 && item.height > 0); assert.equal(item.labelFits, true, `label fits at ${width}`);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `no horizontal overflow at ${width}`);
    assert.deepEqual(await page.locator('#guide .service-link').evaluateAll(nodes => nodes.map(node => node.dataset.info)), ['guide','terms','privacy','safety','survey','about']);
    assert.deepEqual(errors, [], `no console errors at ${width}`);
    await context.close();
  }
  console.log(JSON.stringify({status:'PASS', widths:[320,360,375,390,412,430], checks:['six-buttons','centered-flex','three-column-mobile','no-truncation','no-horizontal-overflow','no-page-errors']}, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
