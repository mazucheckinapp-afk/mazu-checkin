import { readFileSync, statSync, existsSync } from 'node:fs';

const text = path => readFileSync(path, 'utf8');
const assert = (value, message) => { if (!value) throw new Error(message); };
const index = text('docs/index.html');
const experience = text('docs/experience.js');
const stylesheet = text('docs/experience.css');
const worker = text('docs/sw.js');
const version = JSON.parse(text('docs/version.json'));
const manifest = JSON.parse(text('docs/images/stamps/stamp-manifest.json'));

assert(version.version === '1.7.0-candidate', 'candidate version changed unexpectedly');
assert(version.cacheVersion === 'mazu-checkin-v68-candidate', 'candidate cache key changed unexpectedly');
assert(worker.includes('const CACHE = "mazu-checkin-v68-candidate"'), 'service-worker cache key mismatch');
assert(index.includes('./images/home-hero-approved.webp'), 'home does not use optimized hero');
assert(index.includes('./images/experience/experience-stamp-approved.webp'), 'home does not use optimized stamp');
assert(stylesheet.includes('experience-walk.webp') && stylesheet.includes('experience-photo.webp') && stylesheet.includes('experience-temple.webp'), 'independent experience scenes not referenced');
assert(!stylesheet.includes('experience-storyboard-reference.png'), 'storyboard is still used at runtime');
assert(experience.includes('experience-stamp-approved.webp'), 'experience flow does not use optimized stamp');
assert(experience.includes('experienceStamp') && experience.includes('mazu-experience-stamp-v1'), 'independent experience persistence missing');
assert(experience.includes('step === 3 ? award()'), 'save-photo auto-award rule missing');
assert(!experience.includes('蓋下紀念章'), 'manual stamp action returned');
assert(Object.keys(manifest.stamps).length === 35, 'official stamp manifest count changed');
assert(['docs/images/home-hero-approved.png','docs/images/experience/experience-stamp-approved.png','docs/images/experience/experience-storyboard-reference.png'].every(existsSync), 'required PNG originals were removed');
assert(['docs/images/home-hero-approved.webp','docs/images/experience/experience-stamp-approved.webp','docs/images/experience/experience-walk.webp','docs/images/experience/experience-photo.webp','docs/images/experience/experience-temple.webp'].every(existsSync), 'optimized assets missing');
assert(['home-hero-approved.webp','experience-stamp-approved.webp','experience-walk.webp','experience-photo.webp','experience-temple.webp'].every(asset => worker.includes(asset)), 'optimized assets missing from service-worker cache');
assert(statSync('docs/images/experience/experience-stamp-approved.webp').size < statSync('docs/images/experience/experience-stamp-approved.png').size, 'stamp WebP did not reduce size');
console.log('V1.7.0 candidate static checks: PASS');
