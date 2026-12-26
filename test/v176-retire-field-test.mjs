import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const roots = [path.resolve('D:/mazu-v174-candidate/docs'), path.resolve('docs')];
let release = 0;
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const name=decodeURIComponent(req.url.split('?')[0]); const file=path.resolve(roots[release],'.'+(name==='/'?'/index.html':name)); if(!file.startsWith(roots[release]+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(file).pipe(res);});
await new Promise(resolve=>server.listen(0,'localhost',resolve));
const browser=await playwright.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 const context=await browser.newContext({viewport:{width:390,height:844}}), page=await context.newPage();
 await page.addInitScript(()=>{localStorage.setItem('mazu-smart-install-v2-dismissed','1');Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok){ok({coords:{latitude:24.345222,longitude:120.623583,accuracy:10},timestamp:Date.now()})},watchPosition(){return 123},clearWatch(){}}});});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(`http://localhost:${server.address().port}/`,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>navigator.serviceWorker.controller && window.mazuTestPoints && window.mazuPilgrimage);
 await page.waitForSelector('#testModeToggle',{state:'attached'});
 await page.evaluate(async()=>{const j=await mazuJourneys.active();await mazuJourneys.saveVisit(j,{id:'temple_01',verified:true,time:'2026-12-25T00:00:00Z',reflection:'正式保護',photos:[new Blob(['formal-photo'],{type:'image/jpeg'})]});await mazuTestPoints.save({pointId:'test_point_36_jiadong_tianhou',isTestRecord:true,verified:true,time:'2026-12-25T00:00:00Z',reflection:'舊測試資料'});});
 await page.locator('.bottom [data-panel=explore]').click(); await page.locator('#testModeToggle').click();
 await page.waitForFunction(()=>window.mazuGpsCoordinator?.status().owner==='test');
 release=1;
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
 await page.evaluate(async()=>{for(let i=0;i<150;i++){const r=await navigator.serviceWorker.getRegistration();if(r?.waiting){r.waiting.postMessage({type:'SKIP_WAITING'});return}await new Promise(resolve=>setTimeout(resolve,200));}throw Error('waiting worker missing');});
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.includes('/sw.js'));
 await page.reload({waitUntil:'networkidle'}); await page.waitForFunction(()=>window.mazuPilgrimage && window.mazuGpsCoordinator);
 assert.equal(await page.locator('#testPointPanel,#testModeToggle,#testCheckin').count(),0);
 assert.equal(await page.evaluate(()=>window.mazuGpsCoordinator.status().owner),null);
 const check=await page.evaluate(async()=>{const j=await mazuJourneys.active(),visits=await mazuJourneys.visits(j.id),v=visits.find(x=>x.id==='temple_01');const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('mazu-test-points');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});const rows=await new Promise((resolve,reject)=>{const r=db.transaction('records').objectStore('records').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();return {temples:mazuPilgrimage.getState().temples.length,formal:visits.length,reflection:v.reflection,photo:await v.photos[0].text(),test:rows.length,testReflection:rows[0].reflection};});
 assert.deepEqual(check,{temples:35,formal:1,reflection:'正式保護',photo:'formal-photo',test:1,testReflection:'舊測試資料'});
 await page.addScriptTag({url:'/test-mode.js'}); await page.evaluate(()=>window.dispatchEvent(new Event('load'))); await page.waitForTimeout(150);
 assert.equal(await page.locator('#testPointPanel').count(),0); assert.equal(await page.evaluate(()=>window.mazuGpsCoordinator.status().owner),null);
 await page.locator('.bottom [data-panel=assistant]').click(); assert.equal(await page.locator('#assistantTemple option').count(),35); assert.doesNotMatch(await page.locator('#assistantRoot').textContent(),/第36|賴家村/);
 await page.locator('[data-assistant-start]').click(); await page.waitForFunction(()=>window.mazuGpsCoordinator.status().owner==='formal'); await page.locator('[data-assistant-stop]').click();
 assert.deepEqual(errors,[]); console.log('PASS upgrade from active test mode; retained isolated and formal records; 35 temples; retired script cannot reactivate');
 await context.close();
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
