import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';
const root = path.resolve('docs');
const server = http.createServer((req,res) => { const file = path.resolve(root, `.${decodeURIComponent(req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0])}`); if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end(); res.setHeader('Content-Type', ({'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'})[path.extname(file)] || 'application/octet-stream'); fs.createReadStream(file).pipe(res); });
await new Promise(resolve => server.listen(0,'localhost',resolve));
const browser = await playwright.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 for (const width of [320,390,430,1280]) {
  const context = await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}); const page=await context.newPage();
  await page.route('**/pilgrimage-trend-engine.js',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'pilgrimage-trend-engine.js'),'utf8')+`\n{const original=window.mazuTrendEngine.createTrendEngine;window.mazuTrendEngine.createTrendEngine=(...args)=>{const engine=original(...args),expire=engine.expire;engine.expire=(...a)=>window.__forceTrend?{trend:window.__forceTrend}:expire(...a);return engine}}`}));
  await page.addInitScript(() => { localStorage.setItem('mazu-smart-install-v2-dismissed','1'); let cb; Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok){cb=ok; window.__watchCount=(window.__watchCount||0)+1; return 1},clearWatch(){},getCurrentPosition(ok){if(cb) cb({coords:{latitude:24.345222,longitude:120.623583,accuracy:10},timestamp:Date.now()}); ok({coords:{latitude:24.345222,longitude:120.623583,accuracy:10},timestamp:Date.now()})}}}); window.__position=(timestamp=Date.now())=>cb?.({coords:{latitude:24.345222,longitude:120.623583,accuracy:10},timestamp}); });
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://localhost:${server.address().port}/`,{waitUntil:'networkidle'}); await page.locator('.bottom [data-panel=assistant]').click();
  await page.waitForSelector('#formalReadinessCard');
  await page.waitForFunction(()=>{const el=document.querySelector('.journey-trend-card img');return el?.complete && el.naturalWidth===1279 && el.naturalHeight===720});
  if (width === 390) {
    await page.evaluate(async () => { const journey=await window.mazuJourneys.active(); await window.mazuJourneys.saveVisit(journey,{id:'temple_01',verified:true,time:new Date().toISOString(),reflection:'隔離測試心得',photos:[new Blob(['photo-test'],{type:'image/jpeg'})]}); });
    await page.reload({waitUntil:'networkidle'}); await page.locator('.bottom [data-panel=assistant]').click(); await page.waitForSelector('#formalReadinessCard');
    const saved=await page.evaluate(async()=>{const j=await window.mazuJourneys.active(); const rows=await window.mazuJourneys.visits(j.id); const v=rows.find(x=>x.id==='temple_01'); return {reflection:v?.reflection,photo:await v?.photos?.[0]?.text(),verified:v?.verified}});
    assert.deepEqual(saved,{reflection:'隔離測試心得',photo:'photo-test',verified:true});
  }
  assert.deepEqual((await page.locator('#assistantRoot > article > h3').allTextContents()).map(s=>s.trim()),['智慧朝聖之路','我的巡禮目的地','最近三間宮廟','智慧巡禮就緒狀態','今日巡禮成果']);
  assert.equal(await page.locator('[data-assistant-start]').isEnabled(),true); assert.equal(await page.locator('[data-assistant-stop]').isDisabled(),true);
  assert.match(await page.locator('.assistant-distance').textContent(),/等待有效定位/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('[data-assistant-start]').click(); await page.waitForFunction(()=>window.mazuPilgrimage.getState().touring);
  assert.equal(await page.locator('[data-assistant-start]').isDisabled(),true); assert.equal(await page.locator('[data-assistant-stop]').isEnabled(),true);
  await page.waitForTimeout(1100); assert.equal((await page.locator('#assistantElapsed').textContent()).split('：').pop(),await page.locator('#assistantElapsedResult').textContent());
  assert.equal(await page.evaluate(()=>window.__watchCount),1);
  await page.evaluate(()=>window.__position()); await page.waitForFunction(()=>!document.querySelector('.assistant-distance').textContent.includes('等待'));
  assert.ok(await page.locator('.distance-value').count()); assert.match(await page.locator('.distance-unit').textContent(),/公尺|公里/);
  assert.equal(await page.locator('.distance-panel').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  if(width===390) {
    for(const [state,bg] of [['approaching','rgb(229, 243, 231)'],['leaving','rgb(255, 240, 222)'],['steady','rgb(239, 239, 236)'],['analysing','rgb(229, 239, 250)']]) {
      await page.evaluate(trend=>{window.__forceTrend=trend;window.dispatchEvent(new CustomEvent('mazu-panel-change',{detail:{id:'assistant'}}))},state);
      assert.equal(await page.locator('.journey-trend-content').evaluate(el=>getComputedStyle(el).backgroundColor),bg);
      assert.equal(await page.locator('.assistant-trend strong').textContent(),await page.evaluate(trend=>window.mazuTrendEngine.presentation(trend).label,state));
      assert.equal(await page.locator('.trend-icon svg').innerHTML(),await page.evaluate(trend=>{const el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.innerHTML=window.mazuTrendEngine.presentation(trend).svg;return el.innerHTML},state));
    }
    await page.evaluate(()=>{window.__forceTrend='';window.dispatchEvent(new CustomEvent('mazu-panel-change',{detail:{id:'assistant'}}))});
  }
  if(width===390) { await page.evaluate(()=>window.scrollTo(0,0)); await page.screenshot({path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v177-dashboard-mobile.png',fullPage:true}); }
  await page.evaluate(()=>{ window.mazuWakeLock.status=()=>({supported:true,held:true,owner:'formal',userEnabled:true}); window.mazuAudio.status=()=>({initialized:true,hasSuccessfulPlayback:true,lastResult:'ended',name:'測試',settings:{muted:false,volume:50}}); window.dispatchEvent(new Event('mazu-wake-lock-state')); });
  assert.equal(await page.locator('#assistantReadySummary').textContent(),'全部已就緒');
  await page.evaluate(()=>{window.mazuAudio.status=()=>({initialized:true,hasSuccessfulPlayback:true,lastResult:'ended',name:'測試',settings:{muted:true,volume:50}}); document.dispatchEvent(new Event('mazu-audio-status'));});
  assert.match(await page.locator('#assistantReadySummary').textContent(),/聲音提醒/); assert.match(await page.locator('#formalReadinessCard').textContent(),/已靜音/);
  assert.match(await page.locator('.assistant-card .actions a').getAttribute('href'), /travelmode=walking/);
  assert.equal(await page.locator('[data-checkin]').last().isEnabled(),true);
  await page.locator('[data-checkin]').last().click(); assert.equal(await page.locator('#modal').evaluate(el=>el.open),true); await page.locator('#modal').evaluate(el=>el.close());
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('mazu-location-error',{detail:{message:'定位權限遭拒'}}))); assert.match(await page.locator('.assistant-error').textContent(),/定位權限遭拒/); assert.match(await page.locator('.assistant-distance').textContent(),/等待有效定位/); assert.match(await page.locator('#assistantReadySummary').textContent(),/GPS/); assert.equal(await page.locator('.journey-trend-content').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(239, 239, 236)'); assert.equal(await page.locator('.trend-icon svg').innerHTML(),await page.evaluate(()=>{const el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.innerHTML=window.mazuTrendEngine.presentation('waiting').svg;return el.innerHTML}));
  await page.selectOption('#assistantDestination','locked'); await page.selectOption('#assistantTemple',{index:1}); assert.equal(await page.locator('#assistantDestination').inputValue(),'locked');
  await page.evaluate(()=>window.__position(Date.now()-60000)); await page.waitForTimeout(1200); assert.match(await page.locator('.assistant-distance').textContent(),/等待有效定位/);
  await page.locator('[data-assistant-stop]').click(); assert.equal(await page.locator('[data-assistant-start]').isEnabled(),true); assert.equal(await page.locator('[data-assistant-stop]').isDisabled(),true); assert.deepEqual(errors,[]);
  await context.close(); console.log(`${width}px PASS`);
 }
} finally {await browser.close(); await new Promise(resolve=>server.close(resolve));}
