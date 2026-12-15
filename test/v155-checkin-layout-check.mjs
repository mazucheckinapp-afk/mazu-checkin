import fs from 'node:fs';
import path from 'node:path';

const docs = path.resolve(process.argv[2] || 'docs');
const read = name => fs.readFileSync(path.join(docs, name), 'utf8');
const html = read('index.html');
const pilgrimage = read('pilgrimage.js');
const testMode = read('test-mode.js');
const version = JSON.parse(read('version.json'));
const sw = read('sw.js');

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

for (const token of ['#modal.sheet,#testPointDialog.sheet', 'width:calc(100% - 24px)', 'max-width:520px', 'min-width:0', 'max-height:calc(100dvh - 24px)', 'overflow-y:auto', 'overflow-x:clip', 'overscroll-behavior-x:none']) {
  expect(html.includes(token), `Missing constrained check-in layout rule: ${token}`);
}
for (const token of ['#modal .photo-fields', '#testPointForm .photo-fields', '#modal textarea', '#testPointForm textarea', 'overflow-wrap:anywhere']) {
  expect(html.includes(token), `Missing child overflow rule: ${token}`);
}
for (const source of [pilgrimage, testMode]) {
  expect(source.includes("classList.add('checkin-dialog-open')"), 'Dialog open does not lock background scroll');
  expect(source.includes("classList.remove('checkin-dialog-open')"), 'Dialog close does not restore background scroll');
}
expect(version.version === '1.5.5-smart-install.3', 'Unexpected candidate version');
expect(version.cacheVersion === 'mazu-checkin-v37-checkin-layout-local', 'Unexpected candidate cache key');
expect(sw.includes(`const CACHE = '${version.cacheVersion}'`), 'Service Worker cache key differs from version.json');
console.log('PASS V1.5.5 check-in layout contracts');
