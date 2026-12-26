import assert from 'node:assert/strict';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';
const roots=[path.resolve('D:/mazu-v1710-candidate/docs'),path.resolve('D:/mazu-v1711-candidate/docs'),path.resolve('docs')]; let version=0;
const server=http.createServer((req,res)=>{const name=decodeURIComponent(req.url.split('?')[0]);const file=path.resolve(roots[version],'.'+(name==='/'?'/index.html':name));if(!file.startsWith(roots[version]+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();res.writeHead(200,{'content-type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(file).pipe(res)});
await new Promise(r=>server.listen(0,'localhost',r));const base=`http://localhost:${server.address().port}/`;
const browser=await playwright.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
for(const old of [0,1]) {
 version=old;const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await page.addInitScript(()=>localStorage.setItem('mazu-smart-install-v2-dismissed','1'));
 await page.goto(base,{waitUntil:'networkidle'});await page.waitForFunction(()=>navigator.serviceWorker.controller&&window.mazuJourneys);
 await page.evaluate(async()=>{const j=await mazuJourneys.active();await mazuJourneys.saveVisit(j,{id:'temple_01',verified:true,time:'2026-12-25T00:00:00Z',reflection:'保留心得',photos:[new Blob(['保留照片'],{type:'image/jpeg'})]});localStorage.setItem('mazu-experience-stamp-v1',JSON.stringify({awarded:true}));localStorage.setItem('mazu-achievements-v160-notified',JSON.stringify(['classic']));});
 version=2;await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});await page.waitForSelector('#updateModal[open] [data-apply-update]',{timeout:30000});await page.locator('#updateModal [data-apply-update]').click();
 await page.waitForFunction(()=>document.querySelector('meta[name=mazu-build-version]')?.content==='1.7.12-candidate',{timeout:30000});await page.waitForFunction(()=>navigator.serviceWorker.controller&&window.mazuUpdate);
 await page.waitForFunction(()=>window.mazuUpdate.getState().status==='目前已是最新版本',{timeout:15000});
 const data=await page.evaluate(async()=>{const j=await mazuJourneys.active(),v=(await mazuJourneys.visits(j.id)).find(x=>x.id==='temple_01');return {reflection:v.reflection,photo:await v.photos[0].text(),verified:v.verified,stamp:JSON.parse(localStorage.getItem('mazu-experience-stamp-v1')).awarded,achievement:JSON.parse(localStorage.getItem('mazu-achievements-v160-notified')).includes('classic'),oldCache:(await caches.keys()).some(k=>k==='mazu-checkin-v80'||k==='mazu-checkin-v81')}});
 assert.deepEqual(data,{reflection:'保留心得',photo:'保留照片',verified:true,stamp:true,achievement:true,oldCache:true});
 await page.locator('#home [data-panel=guide]').click();await page.waitForSelector('.contact-card');assert.equal(await page.locator('#contactEmail').textContent(),'mazu.checkin.app@gmail.com');
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.mazuUpdate);await page.evaluate(()=>window.mazuUpdate.checkForUpdate({manual:true}));await page.waitForFunction(()=>window.mazuUpdate.getState().status.includes('無法確認'));await context.setOffline(false);await page.evaluate(()=>window.mazuUpdate.checkForUpdate({manual:true}));await page.waitForFunction(()=>window.mazuUpdate.getState().status==='目前已是最新版本',{timeout:15000});
 if(old===1){await page.locator('#home [data-panel=guide]').click().catch(()=>{});await page.evaluate(()=>{document.getElementById('infoBody').innerHTML=window.mazuUpdate.aboutHtml();document.getElementById('infoModal').showModal()});await page.screenshot({path:'test/v1712-version-info.png'});}
 console.log(`PASS isolated V1.7.${old===0?'10':'11'} upgrade, data, contact and offline`);await context.close();
}
}finally{await browser.close();await new Promise(r=>server.close(r));}
