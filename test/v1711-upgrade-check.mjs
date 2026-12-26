import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';
const roots=[path.resolve('D:/mazu-v1710-candidate/docs'),path.resolve('docs')]; let version=0;
const server=http.createServer((req,res)=>{const name=decodeURIComponent(req.url.split('?')[0]);const file=path.resolve(roots[version],'.'+(name==='/'?'/index.html':name));if(!file.startsWith(roots[version]+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();res.writeHead(200,{'content-type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(file).pipe(res)});
await new Promise(resolve=>server.listen(0,'localhost',resolve));
const browser=await playwright.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 const context=await browser.newContext(),page=await context.newPage();await page.route('**/*',route=>route.request().url().startsWith(`http://localhost:${server.address().port}/`)?route.continue():route.abort());await page.addInitScript(()=>localStorage.setItem('mazu-smart-install-v2-dismissed','1'));
 await page.goto(`http://localhost:${server.address().port}/`,{waitUntil:'networkidle'});await page.waitForFunction(()=>navigator.serviceWorker.controller&&window.mazuJourneys);
 await page.evaluate(async()=>{const j=await mazuJourneys.active();await mazuJourneys.saveVisit(j,{id:'temple_01',verified:true,time:'2026-12-25T00:00:00Z',reflection:'保留心得',photos:[new Blob(['保留照片'],{type:'image/jpeg'})]});localStorage.setItem('mazu-experience-stamp-v1',JSON.stringify({awarded:true,awardedAt:'2026-12-25T00:00:00Z'}));localStorage.setItem('mazu-achievements-v160-notified',JSON.stringify(['classic']));});
 version=1;await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();for(let i=0;i<150;i++){if(r.waiting){r.waiting.postMessage({type:'SKIP_WAITING'});return}await new Promise(resolve=>setTimeout(resolve,200))}throw Error('waiting worker missing')});
 await page.waitForFunction(()=>caches.keys().then(keys=>keys.includes('mazu-checkin-v81-candidate')));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.mazuPilgrimage);
 const data=await page.evaluate(async()=>{const j=await mazuJourneys.active(),v=(await mazuJourneys.visits(j.id)).find(x=>x.id==='temple_01');return {reflection:v.reflection,photo:await v.photos[0].text(),verified:v.verified,stamp:JSON.parse(localStorage.getItem('mazu-experience-stamp-v1')).awarded,achievement:JSON.parse(localStorage.getItem('mazu-achievements-v160-notified')).includes('classic'),image:!!(await caches.match('./images/pilgrimage-journey.webp'))}});
 assert.deepEqual(data,{reflection:'保留心得',photo:'保留照片',verified:true,stamp:true,achievement:true,image:true});
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await page.locator('#home [data-panel=guide]').click();await page.waitForSelector('.contact-card');assert.equal(await page.locator('#contactEmail').textContent(),'mazu.checkin.app@gmail.com');
 assert.equal(await page.locator('.tag').textContent(),'手機巡禮版');console.log('PASS isolated V1.7.10 upgrade, photo/reflection/check-in/collection retention and offline contact');await context.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
