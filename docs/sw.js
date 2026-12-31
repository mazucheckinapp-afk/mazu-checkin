const CACHE = "mazu-checkin-v87";
const BUILD_VERSION = "1.8.3";
const CORE_HASHES = {"./fixed-asset-codec.js":"e87967898818bb688bdf3b2e51d7405ed04d5382d164f795e70e88e27dd5bc45","./index.html":"4c1bf43dc44854dd8d87fb316c7e3d530ed46b2ab42d5c07c44e83499cddcafe","./update-manager.js":"8d8a7fb7b246eb9a5a44f24ce194065c2187f5bfdf93f33630ce6235c5626392","./pilgrimage.js":"d38b3c355093037e8d012c62bbe935572c4aa113f1169ad9c4e49e525b4c0038","./journey.css":"a5cde03f87dcba7a1b94e9ed195fbc1c209f0beb3abc125b74596fce08865ed2","./pilgrimage-assistant.js":"c5853f4e00a00cc1515929e0c2dd2d21116617a8e352dd35fe7d304f51230ee2","./journey-store.js":"852562c04683780a130b0f880428993159711acffe8ae5975c90bbfed5362638","./journey-ui.js":"3d2c5d89247a8a416982c020b39ee553d25f3be7a8edbb75bd1b0b63b808711d","./pilgrimage-story.js":"47b5e88323f08604932b05db0f95412f3dca773d321da47f56ff43aaaf460755","./annual-archive-policy.js":"9d9ec73f393af19b600dc522bd97268330cff8d1c89b3970e94567dedef11520","./annual-archive-store.js":"a30fa5f495d15ff3a2cf33ab2d42329e0d6cad13b244524dfeeda486b65699f1","./annual-archive-lifecycle.js":"a3ef23c64f5dc4a41f21fecd1f28637e730335b78c99c139da5590a0a8b8fdc6","./annual-backup-codec.js":"5606fa2cb7283d6137eab400f4450a47c4c89e131cf9b70b0af6fd59f119503c","./annual-encounter.js":"d5648deeef522d2d98ecbf2003c9b0a4f44e8e986ecc217d4b15643da07939a0","./annual-encounter.css":"c95f88ed56f8aedc91da47561edb83f3a3fc6f6bc5b93af2c6eabb31c3426664","./passport.js":"60b7a1fc6cc59ebb30da35c8f04147072ac1acc93041f962b345b1da6d39fef0","./pilgrimage-story.css":"b9c7ecfeaf31d20b2fdb2bb0df067af08638a31fceef9dbd15d82164f3d0d654","./audio-player.js":"bf4deb2ad7849076bd6652fcb4eb44bf735e0effefc41f219647824a96ef2bab","./smart-install.js":"d2db4de54bee564bfc693ea5f4265ecae736da4e5c9128a23b54d3c1d2578460","./annual-album.js":"683e39c569bbe2633c76eb6b681a14df978e021c978e0bac7d3f74cfb989c71d","./annual-album.css":"c26bfbfdd1f3e91f7181fae26a1c8fd10c9d1a9ba609f70a3abe4db36c99d0c2","./annual-album-pdf.js":"878a2771b92b1d7621c7bb98d070037bdeed80d87485ecff7750da1a1e5861b2","./vendor/jspdf.umd.min.js":"0e2ca540064bc064b338700e82e1507772297a5ebf66bb85b83d7890abfa5131","./pilgrimage-light-map.html":"3d1d3849a453b0aaefda0afda223d7638a5b5fa9940221c5d6b01ffd510bae37","./pilgrimage-light-map.js":"9677574dd70b8848e3ca8ce4f4953cbee9598b0d2c4c1830a7bc088938fd5b30","./pilgrimage-light-map.css":"a5441f1719562603085f0fd9b6a96dbebfc0f6845ce74368c5fd3b3213da1d83"};
const ASSETS = [
  "./pilgrimage-light-map.html",
  "./pilgrimage-light-map.js",
  "./pilgrimage-light-map.css",
  "./assets/pilgrimage-light-map.webp",
  "./assets/pilgrimage-light-map-positions.json",
  "./annual-album-pdf.js",
  "./vendor/jspdf.umd.min.js",
  "./assets/annual-pilgrimage-cover.webp",
  "./annual-album.js",
  "./annual-album.css",
  "./",
  "./index.html",
  "./annual-archive-policy.js",
  "./annual-backup-codec.js",
  "./fixed-asset-codec.js",
  "./annual-archive-store.js",
  "./annual-archive-lifecycle.js",
  "./journey-store.js",
  "./journey-ui.js",
  "./journey.css",
  "./backup.css",
  "./experience.css",
  "./experience.js",
  "./pilgrimage-story.css",
  "./pilgrimage-story.js",
  "./annual-encounter.css",
  "./annual-encounter.js",
  "./assets/pilgrimage-story/pilgrimage-story-template.webp",
  "./assets/pilgrimage-story/encounter-stamp-locked.webp",
  "./assets/pilgrimage-story/encounter-stamp-frame.webp",
  "./pilgrimage.js",
  "./update-manager.js",
  "./passport.js",
  "./passport.css",
  "./passport-cover.css",
  "./passport-cover-image.css",
  "./version.json",
  "./temple_data.json",
  "./temple_culture.json",
  "./gps-state-machine.js",
  "./gps-coordinator.js",
  "./pilgrimage-trend-engine.js",
  "./wake-lock-manager.js",
  "./readiness-status.js",
  "./qr-code.js",
  "./audio-player.js",
  "./audio/manifest.json",
  "./audio/01-peace-bell.mp3",
  "./audio/02-mazu-blessing.mp3",
  "./audio/03-culture-walk.mp3",
  "./audio/04-happy-trip.mp3",
  "./audio/05-wind-chimes.mp3",
  "./audio/06-clear-alert.mp3",
  "./culture-guide.js",
  "./research-survey.js",
  "./visitor-counter.js",
  "./share.js",
  "./achievement-engine.js",
  "./achievement-ui.js",
  "./achievement-share.js",
  "./assets/achievements/achievement_07.webp",
  "./assets/achievements/achievement_21.webp",
  "./assets/achievements/achievement_35.webp",
  "./pilgrimage-assistant.js",
  "./pilgrimage-assistant.css",
  "./smart-install.js",
  "./manifest.webmanifest",
  "./icons/mazu-q-192.png",
  "./icons/mazu-q-512.png",
  "./icons/mazu-external-192.png",
  "./icons/mazu-external-512.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/mazu-maskable-192.png",
  "./icons/mazu-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.ico",
  "./icons/favicon-96.png",
  "./icons/favicon-192.png",
  "./assets/nav-memorial-stamp.svg",
  "./assets/nav-compass-color.svg",
  "./images/flag.jpg",
  "./images/install-guide-iphone.webp",
  "./images/install-guide-android.svg",
  "./images/passport-cover-mazu-q.webp",
  "./images/pilgrimage-journey.webp",
  "./images/home-hero-approved.webp",
  "./images/experience/experience-stamp-approved.webp",
  "./images/experience/experience-walk.webp",
  "./images/experience/experience-photo.webp",
  "./images/experience/experience-temple.webp",
  "./images/stamps/placeholder.svg",
  "./images/stamps/stamp-manifest.json",
  "./images/stamps/temple_01.webp",
  "./images/stamps/temple_02.webp",
  "./images/stamps/temple_03.webp",
  "./images/stamps/temple_04.webp",
  "./images/stamps/temple_05.webp",
  "./images/stamps/temple_06.webp",
  "./images/stamps/temple_07.webp",
  "./images/stamps/temple_08.webp",
  "./images/stamps/temple_09.webp",
  "./images/stamps/temple_10.webp",
  "./images/stamps/temple_11.webp",
  "./images/stamps/temple_12.webp",
  "./images/stamps/temple_13.webp",
  "./images/stamps/temple_14.webp",
  "./images/stamps/temple_15.webp",
  "./images/stamps/temple_16.webp",
  "./images/stamps/temple_17.webp",
  "./images/stamps/temple_18.webp",
  "./images/stamps/temple_19.webp",
  "./images/stamps/temple_20.webp",
  "./images/stamps/temple_21.webp",
  "./images/stamps/temple_22.webp",
  "./images/stamps/temple_23.webp",
  "./images/stamps/temple_24.webp",
  "./images/stamps/temple_25.webp",
  "./images/stamps/temple_26.webp",
  "./images/stamps/temple_27.webp",
  "./images/stamps/temple_28.webp",
  "./images/stamps/temple_29.webp",
  "./images/stamps/temple_30.webp",
  "./images/stamps/temple_31.webp",
  "./images/stamps/temple_32.webp",
  "./images/stamps/temple_33.webp",
  "./images/stamps/temple_34.webp",
  "./images/stamps/temple_35.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "GET_VERSION") {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      const complete = (await Promise.all(Object.entries(CORE_HASHES).map(async ([path, expected]) => {
        const response = await cache.match(path);
        if (!response) return false;
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((await response.text()).replace(/\r\n/g, "\n")));
        const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        return actual === expected;
      }))).every(Boolean);
      event.ports[0]?.postMessage({ version: BUILD_VERSION, cache: CACHE, coreComplete: complete });
    })());
  }
  if (event.data?.type === "SKIP_WAITING") {
    event.waitUntil((async () => {
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Never activate over another open page: it may contain unsaved work.
      if (clients.length > 1) {
        event.ports[0]?.postMessage({ accepted: false, reason: "multiple-windows" });
        return;
      }
      event.ports[0]?.postMessage({ accepted: true });
      await self.skipWaiting();
    })());
  }
});

self.addEventListener("activate", (event) => {
  // Retain previous caches for pages still running older code and safe recovery.
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (
    event.request.method !== "GET" ||
    new URL(event.request.url).origin !== self.location.origin
  )
    return;
  if (new URL(event.request.url).pathname.endsWith("/version.json")) return;
  if (event.request.mode === "navigate") {
    if (new URL(event.request.url).pathname.endsWith("/pilgrimage-light-map.html")) {
      event.respondWith(caches.open(CACHE).then(cache => cache.match("./pilgrimage-light-map.html")).then(cached => cached || fetch(event.request)));
      return;
    }
    event.respondWith(
      caches.open(CACHE)
        .then((cache) => cache.match("./index.html"))
        .then((cached) => cached || caches.open(CACHE).then((cache) => cache.match("./")))
        .then((cached) => cached || fetch(event.request)),
    );
    return;
  }
  event.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(event.request))
      .then((cached) => cached || fetch(event.request)),
  );
});
