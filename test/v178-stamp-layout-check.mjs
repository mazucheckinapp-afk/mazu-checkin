import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';
const root=path.resolve('docs');
const server=http.createServer((req,res)=>{const url=decodeURIComponent(req.url.split('?')[0]);const f=path.resolve(root,'.'+(url==='/'?'/index.html':url));if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return res.writeHead(404).end();res.writeHead(200,{'content-type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg'})[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
await new Promise(resolve=>server.listen(0,'localhost',resolve));
const browser=await playwright.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const diagnose=process.argv.includes('--diagnose');
try{
 for(const width of (diagnose?[390]:[320,375,390,430,1280])){
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'}),page=await context.newPage();
  await page.addInitScript(()=>localStorage.setItem('mazu-smart-install-v2-dismissed','1'));
  await page.goto(`http://localhost:${server.address().port}/`,{waitUntil:'networkidle'});
  await page.evaluate(async()=>{const j=await mazuJourneys.active();await mazuJourneys.saveVisit(j,{id:'temple_01',verified:true,time:'2026-12-25T00:00:00Z',reflection:'資料保護測試',photos:[new Blob(['照片資料'],{type:'image/jpeg'})]})});
  await page.reload({waitUntil:'networkidle'}); await page.locator('.bottom [data-panel=stamps]').click(); await page.waitForSelector('.stamp-card .image-shield');
  const data=await page.locator('#stampCards .stamp-card').evaluateAll(cards=>cards.map(card=>{const img=card.querySelector('img'),shield=img.parentElement,name=card.querySelector('strong'),status=card.querySelector('small'),lock=card.querySelector('.lock');const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};return {name:name.textContent,card:rect(card),image:rect(img),shield:rect(shield),title:rect(name),status:rect(status),lock:rect(lock),buttonDisplay:getComputedStyle(card.querySelector('button')).display,shieldDisplay:getComputedStyle(shield).display,pointer:getComputedStyle(img).pointerEvents,draggable:img.draggable}}));
  assert.equal(data.length,35);
  if(diagnose){const bad=data.filter(d=>d.title.y<d.image.y+d.image.h-1);console.log(JSON.stringify({width,sideBySide:bad.length,example:bad[0]||data[0]}));assert.ok(bad.length>0,'baseline should reproduce the defect');await context.close();continue}
  for(const d of data){assert.ok(d.title.y>=d.image.y+d.image.h-1,`${d.name} must be below image`);assert.ok(d.status.y>=d.title.y+d.title.h-1,`${d.name} status below name`);assert.ok(Math.abs(d.image.w-d.image.h)<1,`${d.name} square image`);assert.equal(d.pointer,'none');assert.equal(d.draggable,false);assert.ok(d.title.x>=d.card.x-1&&d.title.x+d.title.w<=d.card.x+d.card.w+1,`${d.name} name overflow`);assert.ok(d.lock.x>=d.image.x+d.image.w-1 || d.lock.y+d.lock.h<=d.image.y+1,`${d.name} lock overlaps image`);}
  assert.ok(data.every(d=>Math.abs(d.card.w-data[0].card.w)<1&&Math.abs(d.card.h-data[0].card.h)<1),'all cards equal size');
  if(width<=430) { assert.equal(await page.locator('#stampCards').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2); if(width>320) assert.ok(data.every(d=>d.title.h<25),`names remain single line at normal size: ${JSON.stringify(data.filter(d=>d.title.h>=25).map(d=>[d.name,d.title.h]))}`); }
  assert.equal(await page.locator('#stampCards .stamp-card').evaluateAll(cards=>cards.every(card=>{const name=card.querySelector('strong'),small=card.querySelectorAll('small'),a=name.getBoundingClientRect(),b=small[0].getBoundingClientRect(),c=small[1].getBoundingClientRect(),lock=card.querySelector('.lock').getBoundingClientRect();return b.top>=a.bottom-1&&c.top>=b.bottom-1&&(lock.bottom<=a.top||lock.left>=a.right)})),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.locator('.stamp-card.earned').count(),1);assert.equal(await page.locator('.stamp-card.locked').count(),34);
  const preserved=await page.evaluate(async()=>{const j=await mazuJourneys.active(),v=(await mazuJourneys.visits(j.id)).find(x=>x.id==='temple_01');return {reflection:v.reflection,photo:await v.photos[0].text(),verified:v.verified}});assert.deepEqual(preserved,{reflection:'資料保護測試',photo:'照片資料',verified:true});
  if(width===390) { await page.evaluate(()=>window.scrollTo(0,0)); await page.screenshot({path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v178-stamp-grid.png',fullPage:true}); await page.addStyleTag({content:'#stampCards .stamp-card button{font-size:1.5em!important}'}); assert.equal(await page.locator('#stampCards .stamp-card').evaluateAll(cards=>cards.every(c=>{const i=c.querySelector('img').getBoundingClientRect(),n=c.querySelector('strong').getBoundingClientRect(),r=c.getBoundingClientRect();return n.top>=i.bottom-1&&n.left>=r.left-1&&n.right<=r.right+1})),true,'large text remains below artwork'); }
  const shield=page.locator('.stamp-card .image-shield').first();assert.equal(await shield.evaluate(el=>!el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))),true);await page.locator('.stamp-card button').first().click();assert.equal(await page.locator('#stampDetailModal').evaluate(e=>e.open),true);
  await context.close();console.log(`${width}px PASS`);
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
