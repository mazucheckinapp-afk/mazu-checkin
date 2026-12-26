import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const root = path.resolve('docs');
const server = http.createServer((req, res) => {
  const file = path.resolve(root, `.${decodeURIComponent(req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0])}`);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type', ({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'})[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const browser = await playwright.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
  for (const width of [320,390,430,1280]) {
    const context = await browser.newContext({viewport:{width,height:900}});
    const page = await context.newPage();
    await page.addInitScript(() => { localStorage.setItem('mazu-smart-install-v2-dismissed','1'); Object.defineProperty(navigator,'standalone',{value:true}); });
    await page.goto(`http://localhost:${server.address().port}/`,{waitUntil:'networkidle'});
    const cards = page.locator('.home-cards > .home-card:not(.home-experience)');
    assert.equal(await cards.count(),4);
    const measurements = await cards.evaluateAll(elements => elements.map(el => {
      const style=getComputedStyle(el), box=el.getBoundingClientRect(), icon=el.querySelector(':scope > span, :scope > img');
      const ib=icon.getBoundingClientRect(), text=[...el.childNodes].find(node=>node.nodeType===Node.TEXT_NODE && node.textContent.trim());
      const range=document.createRange(); range.selectNodeContents(text); const tb=range.getBoundingClientRect();
      return {display:style.display,direction:style.flexDirection,align:style.alignItems,justify:style.justifyContent,textAlign:style.textAlign,box:{x:box.x,y:box.y,width:box.width,height:box.height},icon: {x:ib.x,y:ib.y,width:ib.width,height:ib.height},text:{x:tb.x,y:tb.y,width:tb.width,height:tb.height}};
    }));
    for(const m of measurements) {
      assert.deepEqual([m.display,m.direction,m.align,m.justify,m.textAlign],['flex','column','center','center','center']);
      assert.ok(Math.abs(m.icon.x+m.icon.width/2-(m.box.x+m.box.width/2))<2);
      assert.ok(Math.abs(m.text.x+m.text.width/2-(m.box.x+m.box.width/2))<2);
      assert.ok(m.icon.y+m.icon.height <= m.text.y+1);
      assert.ok(Math.abs((m.icon.y+(m.text.y+m.text.height))/2-(m.box.y+m.box.height/2))<6);
    }
    assert.equal(measurements[0].box.y,measurements[1].box.y); assert.equal(measurements[2].box.y,measurements[3].box.y);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    for(const id of ['stamps','explore','guide']) {await page.locator(`#home [data-panel="${id}"]`).click(); assert.equal(await page.locator(`#${id}`).evaluate(el=>el.classList.contains('active')),true); await page.locator('.bottom [data-panel=home]').click();}
    await page.locator('#install').click(); assert.equal(await page.locator('#pilgrimageSurveyDialog').evaluate(el=>el.open),true); await page.locator('#pilgrimageSurveyClose').click();
    await page.locator('[data-open-experience]').click(); for(let i=0;i<3;i++) await page.locator('[data-experience-next]').click();
    assert.equal(await page.locator('.experience-award [data-info=survey]').count(),0);
    assert.match(await page.locator('.experience-award').textContent(),/恭喜獲得體驗章/);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mazu-experience-stamp-v1')).awarded),true);
    await page.locator('.experience-award [data-experience-stamps]').click(); assert.equal(await page.locator('#stamps').evaluate(el=>el.classList.contains('active')),true); assert.ok(await page.locator('#experienceCollection .earned').count());
    await page.locator('.bottom [data-panel=home]').click(); await page.locator('[data-open-experience]').click(); for(let i=0;i<3;i++) await page.locator('[data-experience-next]').click();
    await page.locator('.experience-award [data-experience-home]').click(); assert.equal(await page.locator('#home').evaluate(el=>el.classList.contains('active')),true);
    await context.close(); console.log(`${width}px PASS`);
  }
} finally {await browser.close(); await new Promise(resolve=>server.close(resolve));}
