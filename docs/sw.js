const CACHE = "mazu-checkin-v90";
const BUILD_VERSION = "1.8.6";
const CORE_HASHES = {"./fixed-asset-codec.js":"e87967898818bb688bdf3b2e51d7405ed04d5382d164f795e70e88e27dd5bc45","./index.html":"bf12eab20d89c94fdfb10a5e836493dc5e8e459c79c6b78545b6ba987af2fd07","./update-manager.js":"bc1772896b4d39e69314f97a30e6d2fd55d064fa91184f41be14a2437cacbdb8","./pilgrimage.js":"60421d8b47e2afca233d7013aba0568204739322d70a72e10f9babca693bc8bd","./journey.css":"a5cde03f87dcba7a1b94e9ed195fbc1c209f0beb3abc125b74596fce08865ed2","./pilgrimage-assistant.js":"040380ca0b8fdd7a472d529716a2080de7f2dbca306ab70523704bfb446ec949","./journey-store.js":"8b863cf85a543da49c86e17e7de36e64cff71bdb0236bfee953bece2031996c3","./journey-ui.js":"dd71b8adb8e9a1c83435dd7b73f8092e525e1189d1939859be0ad4a05194f51f","./pilgrimage-story.js":"14c77538066db52eba08b586b4545d9b44d4cc11f6a5facdd781dd8b858f3d29","./annual-archive-policy.js":"9d9ec73f393af19b600dc522bd97268330cff8d1c89b3970e94567dedef11520","./annual-archive-store.js":"a30fa5f495d15ff3a2cf33ab2d42329e0d6cad13b244524dfeeda486b65699f1","./annual-archive-lifecycle.js":"a3ef23c64f5dc4a41f21fecd1f28637e730335b78c99c139da5590a0a8b8fdc6","./annual-backup-codec.js":"dff7492e4dc05df8050cc96f71cf81365cff597b1ebfc1293bb1d2f9db1ddc67","./annual-encounter.js":"7c72e1e93f1ae3f5482ea9eac0fff3e7e70eec38d661bcd25e6500583964dc5f","./annual-encounter.css":"c95f88ed56f8aedc91da47561edb83f3a3fc6f6bc5b93af2c6eabb31c3426664","./passport.js":"60b7a1fc6cc59ebb30da35c8f04147072ac1acc93041f962b345b1da6d39fef0","./pilgrimage-story.css":"b9c7ecfeaf31d20b2fdb2bb0df067af08638a31fceef9dbd15d82164f3d0d654","./audio-player.js":"bf4deb2ad7849076bd6652fcb4eb44bf735e0effefc41f219647824a96ef2bab","./smart-install.js":"d2db4de54bee564bfc693ea5f4265ecae736da4e5c9128a23b54d3c1d2578460","./annual-album.js":"7991f577cec2d67329271989ffb95b42881bf35b93da47b96f8f4f2486a2a743","./annual-album.css":"c26bfbfdd1f3e91f7181fae26a1c8fd10c9d1a9ba609f70a3abe4db36c99d0c2","./annual-album-pdf.js":"6c75778542b52efecce4d1c4fdf47290876df2079e41147a9131dbe0f6942af4","./vendor/jspdf.umd.min.js":"0e2ca540064bc064b338700e82e1507772297a5ebf66bb85b83d7890abfa5131","./pilgrimage-light-map.html":"2f1fb3d642043f1881f5fd252adc3a5a5ec3ddb43371e7ad87eb5965339638bd","./pilgrimage-light-map.js":"03ad22b92e4db376ad808b8db989fa783fcd469c7df38bf7fd2d62b2bbef6d69","./pilgrimage-light-map.css":"c4cb3119f2b81529b32609c94c56bee501a5cc1a3cd292a9cf920e9f974119c1","./experience.js":"a8c72e3912f1c312a4f8791e88ce5676bede67333aeb5a610b7c092bb1515988","./research-survey.js":"4a5fdfdb5d79f20c877f525b6fd65a6912abb680a430c1d51c34f6474dfd81f2"};
const ASSETS = [
  "./visitor-counter.js",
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

async function hasCompleteCore(cache) {
  return (await Promise.all(Object.entries(CORE_HASHES).map(async ([path, expected]) => {
    const response = await cache.match(path);
    if (!response) return false;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((await response.text()).replace(/\r\n/g, "\n")));
    const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    return actual === expected;
  }))).every(Boolean);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    // Natural activation must verify the same core files as a prompted update.
    if (!(await hasCompleteCore(cache))) throw new Error("Incomplete service worker core");
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "GET_VERSION") {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      const complete = await hasCompleteCore(cache);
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
