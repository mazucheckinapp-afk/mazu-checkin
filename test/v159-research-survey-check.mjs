import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import playwright from 'file:///C:/Users/MiracleMind_Admin/.codex/test36-runner/node_modules/playwright-core/index.js';

const { chromium } = playwright;
const root = path.resolve(process.argv[2] || 'docs');
const temples = JSON.parse(fs.readFileSync(path.join(root, 'temple_data.json'), 'utf8'));
const formal = temples.find(item => item.id === 'temple_01');
const secondFormal = temples.find(item => item.id === 'temple_02');
const thirdFormal = temples.find(item => item.id === 'temple_03');
const testPoint = JSON.parse(fs.readFileSync(path.join(root, 'test_points.json'), 'utf8')).points[0];
const mime = { '.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json' };
const image = { name:'checkin.png', mimeType:'image/png', buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLefAAAAABJRU5ErkJggg==', 'base64') };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  const file = pathname === '/' ? path.join(root, 'index.html') : path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, {'content-type':mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, 'localhost', resolve));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true });

async function newFormalPage(context, captureOpen = false) {
  const page = await context.newPage();
  await page.addInitScript(({ formal, testPoint, captureOpen }) => {
    let target = {...formal}; let next = 1; let failPosition = false; const watchers = new Map();
    const position = () => ({ coords:{ latitude:target.latitude, longitude:target.longitude, accuracy:8 }, timestamp:Date.now() });
    navigator.geolocation.getCurrentPosition = (ok, fail) => queueMicrotask(() => failPosition ? fail?.({code:1}) : ok(position()));
    navigator.geolocation.watchPosition = ok => { const id=next++; watchers.set(id, ok); queueMicrotask(() => ok(position())); return id; };
    navigator.geolocation.clearWatch = id => watchers.delete(id);
    window.confirm = () => true;
    if (captureOpen) {
      window.__surveyOpen = [];
      window.open = target => { window.__surveyOpen.push(target); return null; };
    }
    window.__surveyTest = { setTarget(value) { target={...value}; for (const callback of watchers.values()) callback(position()); }, setFailure(value) { failPosition = value; } };
  }, { formal, testPoint, captureOpen });
  await page.goto(url, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => Boolean(window.mazuPilgrimage?.getState?.().journey && document.querySelector('[data-checkin="temple_01"]')));
  return page;
}

async function saveFormal(page, templeId) {
  await page.locator('[data-panel="explore"]').click();
  await page.locator(`[data-checkin="${templeId}"]`).click();
  await page.waitForSelector('#modal[open]');
  const photo = templeId === 'temple_01' ? '#photo1Album' : '#photo1Album';
  await page.locator(photo).setInputFiles(image);
  await page.locator('#confirm').click();
  await page.waitForFunction(id => !document.getElementById('modal').open && window.mazuPilgrimage.getState().records.get(id)?.verified, templeId);
}

try {
  const context = await browser.newContext({ viewport:{width:390,height:844} });
  const page = await newFormalPage(context);

  await page.locator('[data-checkin="temple_01"]').click();
  await page.locator('#cancel').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('mazu_research_survey_invitation_shown_v1')), null, 'Cancel must not claim invitation');

  await page.locator('[data-checkin="temple_01"]').click();
  await page.locator('#photo1Album').setInputFiles(image);
  await page.evaluate(() => window.__surveyTest.setFailure(true));
  await page.locator('#confirm').click();
  await page.waitForFunction(() => document.getElementById('checkinStatus').textContent.includes('未取得定位權限'));
  assert.equal(await page.locator('#researchSurveyDialog[open]').count(), 0, 'Failed check-in must not invite');
  await page.evaluate(() => window.__surveyTest.setFailure(false));
  await page.locator('#cancel').click();

  await saveFormal(page, 'temple_01');
  await page.waitForSelector('#stampCeremonyModal[open]');
  await page.waitForSelector('#researchSurveyDialog[open]', {timeout:5000});
  assert.equal(await page.locator('#researchSurveyDialog h2').textContent(), '恭喜您完成巡禮打卡！');
  assert.equal(await page.locator('#researchSurveyDialog').textContent().then(value => value.includes('本邀請僅顯示一次。')), true);
  for (const width of [320, 360, 375, 390, 430]) {
    await page.setViewportSize({ width, height:844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Survey dialog overflows at ${width}px`);
  }
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({ path:'C:/Users/MiracleMind_Admin/.codex/test36-runner/v159-research-survey-mobile.png', fullPage:true });
  await page.locator('#researchSurveyLater').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('mazu_research_survey_invitation_shown_v1')), '1', 'Later must persist one-time state');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => Boolean(window.mazuPilgrimage?.getState?.().journey));
  assert.equal(await page.locator('#researchSurveyDialog[open]').count(), 0, 'Reload must not reopen invitation');

  await page.evaluate(point => window.__surveyTest.setTarget(point), secondFormal);
  await saveFormal(page, 'temple_02');
  await page.waitForTimeout(2300);
  assert.equal(await page.locator('#researchSurveyDialog[open]').count(), 0, 'Second check-in must not invite again');

  await page.evaluate(() => localStorage.removeItem('mazu_research_survey_invitation_shown_v1'));
  await page.evaluate(point => window.__surveyTest.setTarget(point), formal);
  await page.locator('[data-panel="explore"]').click();
  await page.locator('[data-checkin="temple_01"]').click();
  await page.waitForSelector('#modal[open]');
  await page.locator('#confirm').click();
  await page.waitForFunction(() => !document.getElementById('modal').open);
  await page.waitForTimeout(2300);
  assert.equal(await page.locator('#researchSurveyDialog[open]').count(), 0, 'Editing an existing check-in must not invite');

  await page.evaluate(point => window.__surveyTest.setTarget(point), thirdFormal);
  await saveFormal(page, 'temple_03');
  await page.waitForSelector('#researchSurveyDialog[open]', {timeout:5000});
  assert.equal(await page.locator('#researchSurveyDialog[open]').count(), 1, 'Existing-user data plus a new formal check-in must invite once');
  await page.locator('#researchSurveyLater').click();

  await page.evaluate(point => window.__surveyTest.setTarget(point), testPoint);
  await page.locator('[data-panel="explore"]').click();
  await page.locator('#testModeToggle').click();
  await page.locator('#testCheckin').click();
  await page.locator('#testPhoto1Album').setInputFiles(image);
  await page.locator('#testPointForm').evaluate(form => form.requestSubmit());
  await page.waitForFunction(() => !document.getElementById('testPointDialog').open);
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#researchSurveyDialog[open]').count(), 0, 'Test point must not invite');
  await context.close();

  const primary = await browser.newContext({ viewport:{width:390,height:844} });
  const primaryPage = await newFormalPage(primary, true);
  await saveFormal(primaryPage, 'temple_01');
  await primaryPage.waitForSelector('#researchSurveyDialog[open]', {timeout:5000});
  await primaryPage.locator('#researchSurveyOpen').click();
  assert.deepEqual(await primaryPage.evaluate(() => window.__surveyOpen), ['https://docs.google.com/forms/d/e/1FAIpQLSeLWbQX-FvbgSOYj74VCg-jZN4J3eptw-bqHlBYD7pct2WHeA/viewform?usp=header'], 'Primary action must only open the B survey URL');
  assert.equal(await primaryPage.evaluate(() => localStorage.getItem('mazu_research_survey_invitation_shown_v1')), '1', 'Primary action must persist one-time state');
  await primary.close();

  const disabled = await browser.newContext({ viewport:{width:390,height:844} });
  const disabledPage = await disabled.newPage();
  const source = fs.readFileSync(path.join(root, 'research-survey.js'), 'utf8').replace('const RESEARCH_SURVEY_ENABLED = true;', 'const RESEARCH_SURVEY_ENABLED = false;');
  await disabledPage.route('**/research-survey.js', route => route.fulfill({ contentType:'text/javascript', body:source }));
  await disabledPage.goto(url, {waitUntil:'domcontentloaded'});
  await disabledPage.waitForFunction(() => Boolean(window.mazuResearchSurvey));
  assert.equal(await disabledPage.locator('[data-info="feedback"]').isHidden(), true, 'Disabled survey mode must hide manual entry');
  assert.equal(await disabledPage.evaluate(() => window.mazuResearchSurvey.offerAfterSuccessfulFormalCheckin()), false, 'Disabled survey mode must not claim automatic invite');
  await disabled.close();

  console.log(JSON.stringify({status:'PASS', firstFormalInvite:true, existingUserNextNewFormalInvite:true, laterAndPrimaryPersistent:true, repeatedAndEditSuppressed:true, testPointSuppressed:true, disabledMode:true}, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
