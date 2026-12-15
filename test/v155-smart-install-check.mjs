import fs from 'node:fs';
import path from 'node:path';

const docs = path.resolve(process.argv[2] || 'docs');
const read = name => fs.readFileSync(path.join(docs, name), 'utf8');
const smart = read('smart-install.js');
const pilgrimage = read('pilgrimage.js');
const html = read('index.html');
const sw = read('sw.js');
const version = JSON.parse(read('version.json'));

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

expect(html.includes('<script src="./smart-install.js" defer></script>'), 'Smart Install module is not loaded');
expect(!pilgrimage.includes('beforeinstallprompt'), 'Legacy install handler is still present');
for (const token of ['beforeinstallprompt', 'appinstalled', 'display-mode: standalone', 'navigator.standalone', 'Threads|FBAN|FBAV|FB_IAB|Instagram|MicroMessenger', "'install'", "'inapp'", "'ios'", "'android'"]) {
  expect(smart.includes(token), `Missing Smart Install behavior: ${token}`);
}
expect(smart.includes("url.search = '?install=1'"), 'Install deep link is missing');
expect(smart.includes("localStorage.setItem(STORAGE_KEY, '1')"), 'Dismissal state is missing');
expect(!/prompt\(\);\s*await/.test(smart), 'Install prompt must not await before prompt()');
expect(version.version === '1.5.5-smart-install.2', 'Unexpected candidate version');
expect(version.cacheVersion === 'mazu-checkin-v36-smart-install-image-local', 'Unexpected candidate cache key');
expect(sw.includes(`const CACHE = '${version.cacheVersion}'`), 'Service Worker cache key differs from version.json');
expect(sw.includes("'./smart-install.js'"), 'Service Worker does not precache Smart Install');
expect(smart.includes('./images/install-guide-iphone.png'), 'iPhone visual guide is not referenced');
expect(sw.includes("'./images/install-guide-iphone.png'"), 'Service Worker does not precache iPhone visual guide');
expect(!/install-guide-iphone\.webp/.test([smart, sw, html].join('\n')), 'Cancelled WebP reference remains');
const assets = [...sw.matchAll(/'\.\/([^']+)'/g)].map(match => match[1]);
const missing = assets.filter(asset => !fs.existsSync(path.join(docs, asset)));
expect(missing.length === 0, `Service Worker has missing assets: ${missing.join(', ')}`);
expect(!/agri-plant-quiz|firebase|農業丙級|web\.app/i.test([smart, html, sw, JSON.stringify(version)].join('\n')), 'Agricultural project settings leaked into candidate');
expect(fs.existsSync(path.join(docs, 'share.js')), 'Existing share module is missing');
expect(!smart.includes('navigator.share'), 'Smart Install must not replace the existing social sharing flow');
console.log('PASS v1.5.5 Smart Install contracts');
