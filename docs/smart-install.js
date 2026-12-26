(() => {
  'use strict';
  // Retains the V1.5.5 native-install lifecycle. UA is only a fallback guide hint.
  const STORAGE_KEY = 'mazu-smart-install-v2-dismissed';
  const FORMAL_URL = 'https://mazucheckinapp-afk.github.io/mazu-checkin/';
  const CHROME_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.android.chrome';
  const INTENT_GUARD_MS = 2500;
  const $ = selector => document.querySelector(selector);
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const line = /Line\//i.test(ua);
  const social = /Threads|FBAN|FBAV|FB_IAB|Instagram|MicroMessenger/i.test(ua);
  const googleSearch = /\bGSA\//i.test(ua);
  const webView = /\bwv\b|; wv\)|Version\/4\.0.*Chrome/i.test(ua);
  const chromeToken = /(?:Chrome|CriOS)\//i.test(ua);
  const chromeExcluded = /(EdgA|EdgiOS|OPR|Opera|SamsungBrowser|MiuiBrowser|HuaweiBrowser|YaBrowser)/i.test(ua);
  const chromeLike = chromeToken && !chromeExcluded;
  const embeddedHint = line || social || googleSearch || webView;
  const iosSafari = ios && /Safari/i.test(ua) && /Version\//i.test(ua) && !embeddedHint && !/(CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo)/i.test(ua);
  const mobile = ios || android;
  let installed = false;
  const standalone = () => installed || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let deferredPrompt = null;
  let pending = false;
  let opener = null;
  let currentView = 'welcome';
  let intentOpening = false;
  let lastIntentAt = 0;

  const styles = `.smart-install-dialog{border:0;padding:0;background:transparent;max-width:min(520px,calc(100% - 24px));width:100%;max-height:calc(100dvh - 24px);border-radius:24px;box-shadow:0 20px 55px #28161373}.smart-install-dialog::backdrop{background:#28161392}.smart-install-card{position:relative;max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;padding:26px 20px 20px;border-radius:24px;background:#fffaf6;color:#422d2b;text-align:center}.smart-install-card h2{margin:4px 38px 6px;font-size:23px;color:#923b37}.smart-install-card p{margin:7px 0;color:#806a60;line-height:1.6}.smart-install-close{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;border-radius:50%;background:#f1e2d8;color:#74463e;font-size:25px;line-height:1}.smart-install-perks{display:flex;justify-content:center;gap:7px;flex-wrap:wrap;margin:14px 0}.smart-install-perks span{padding:6px 10px;border-radius:999px;background:#fff0e2;color:#923b37;font-size:13px;font-weight:800}.smart-install-actions{display:grid;gap:9px;margin-top:15px}.smart-install-actions button{width:100%;min-height:48px;border:1px solid #a34740;border-radius:13px;padding:10px 14px;font:inherit;font-weight:800}.smart-install-primary{background:#a34740;color:#fff}.smart-install-secondary{background:#fff;color:#923b37}.smart-install-steps{text-align:left;display:grid;gap:10px;margin:17px 0}.smart-install-step{display:grid;grid-template-columns:40px 1fr;gap:10px;align-items:center;padding:11px;border-radius:15px;background:#fff3ea;color:#6f4d42}.smart-install-step i{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:#a34740;color:#fff;font-style:normal;font-size:18px;font-weight:900}.smart-install-step strong,.smart-install-step small{display:block}.smart-install-step small{margin-top:2px;color:#806a60;line-height:1.45}.smart-install-note{font-size:13px!important}.smart-install-url{display:block;margin-top:8px;color:#923b37;overflow-wrap:anywhere;font-size:12px}.smart-install-status{min-height:1.6em;font-size:13px!important;font-weight:700}.smart-install-guide{margin-top:16px;padding:14px;border:1px solid #f0dfd5;border-radius:15px;background:#fffdf9}.smart-install-guide h3{margin:0 0 7px;color:#923b37;font-size:16px}.smart-install-guide p{margin:5px 0;font-size:13px}.smart-install-guide button{min-height:48px;margin-top:9px;border:1px solid #c78b7a;border-radius:10px;background:#fff;color:#923b37;padding:9px 11px;font:inherit;font-weight:800}.smart-install-visual{display:block;width:100%;height:auto;margin:14px auto 4px;border:1px solid #f0dfd5;border-radius:14px}.smart-install-figure-note{margin:5px 0 0!important;font-size:12px!important;color:#8b7469!important}.install.is-smart-install{display:inline-flex;align-items:center;gap:6px}.install[hidden]{display:none!important}@media(max-width:360px){.smart-install-card{padding:23px 14px 16px}.smart-install-card h2{font-size:21px}.smart-install-step{grid-template-columns:34px 1fr}.smart-install-step i{width:34px;height:34px}}`;

  const closeDialog = () => { const dialog = $('#smart-install-dialog'); if (dialog?.open) dialog.close(); };
  const setStatus = text => { const node = $('#smart-install-status'); if (node) node.textContent = text; };
  const intentUrl = () => `intent://mazucheckinapp-afk.github.io/mazu-checkin/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(FORMAL_URL)};end`;
  const setPrimary = (show, text = '') => { const button = $('#smart-install-primary'); if (button) { button.hidden = !show; button.textContent = text; } };
  function copyUrl() {
    const failed = () => setStatus('無法自動複製，請長按下方網址後貼到 Chrome 的網址列。');
    if (!navigator.clipboard?.writeText) return failed();
    navigator.clipboard.writeText(FORMAL_URL).then(() => setStatus('網站網址已複製；請在 Chrome 的網址列貼上開啟。'), failed);
  }
  function showDialog() {
    const dialog = $('#smart-install-dialog');
    if (!dialog || standalone()) return;
    if (!dialog.open) dialog.showModal();
    $('#smart-install-close')?.focus();
  }
  const safariIcon = size => `<svg width="${size}" height="${size}" viewBox="0 0 96 96" role="img" aria-label="Safari 藍色指南針示意圖"><rect x="1" y="1" width="94" height="94" rx="22" fill="#fff" stroke="#e4ded9" stroke-width="2"/><circle cx="48" cy="48" r="38" fill="#1585d8"/><circle cx="48" cy="48" r="33" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 5"/><path d="M65 29 54 54 30 67 42 42Z" fill="#fff"/><path d="M65 29 54 54 42 42Z" fill="#e6373f"/><circle cx="48" cy="48" r="3" fill="#fff"/></svg>`;
  async function copyIosUrl() {
    let copied = false;
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(FORMAL_URL); copied = true; } } catch (_) {}
    if (!copied) {
      const input = $('#smart-install-ios-url');
      try { input.focus(); input.select(); input.setSelectionRange(0, input.value.length); copied = document.execCommand('copy'); } catch (_) {}
    }
    $('#smart-install-ios-status').textContent = copied ? '✓ 網址已複製！\n請回到手機主畫面，找到 Safari，開啟後貼上網址。' : '無法自動複製，請選取下方完整網址並複製。';
  }
  function launchChromeIntent() {
    const now = Date.now();
    if (intentOpening || now - lastIntentAt < INTENT_GUARD_MS) {
      setStatus('已送出一次 Chrome 開啟要求；若未切換，請改用複製網址。');
      return;
    }
    intentOpening = true;
    lastIntentAt = now;
    setStatus('正在嘗試以 Chrome 開啟；瀏覽器可能阻擋跳轉，若未切換請複製網址。');
    window.setTimeout(() => {
      intentOpening = false;
      setStatus('若仍在目前畫面，請複製網址後貼到 Chrome 的網址列；本站無法確認是否已切換。');
    }, INTENT_GUARD_MS);
    window.location.assign(intentUrl());
  }
  function browserName() {
    if (googleSearch) return 'Google 搜尋 App';
    if (line) return 'LINE';
    if (/Threads/i.test(ua)) return 'Threads';
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
    if (webView) return '內建瀏覽器';
    return '目前的瀏覽環境';
  }
  function bindChromeActions() {
    $('#smart-install-open-chrome')?.addEventListener('click', launchChromeIntent);
    $('#smart-install-chrome-store')?.addEventListener('click', () => {
      window.open(CHROME_PLAY_URL, '_blank', 'noopener');
      setStatus('已嘗試開啟 Chrome 下載頁；若商店無法使用，仍可複製網址。');
    });
    $('#smart-install-copy')?.addEventListener('click', copyUrl);
    $('#smart-install-continue')?.addEventListener('click', closeDialog);
    $('#smart-install-show-steps')?.addEventListener('click', () => openGuide('android'));
  }
  function renderChromeGuide() {
    const title = $('#smart-install-title'), body = $('#smart-install-body');
    if (!title || !body) return;
    currentView = 'chrome-guide';
    title.textContent = '享受完整的 App 體驗';
    body.innerHTML = `<p>${browserName()}尚未提供有效的直接安裝功能。建議使用 Google Chrome 安裝媽祖智慧打卡。</p><div class="smart-install-actions"><button type="button" class="smart-install-primary" id="smart-install-open-chrome">使用 Chrome 開啟</button><button type="button" class="smart-install-secondary" id="smart-install-chrome-store">尚未安裝 Chrome？前往下載</button><button type="button" class="smart-install-secondary" id="smart-install-copy">複製網站網址</button><button type="button" class="smart-install-secondary" id="smart-install-show-steps">查看三步驟操作示意</button><button type="button" class="smart-install-secondary" id="smart-install-continue">暫不安裝，繼續使用網頁版</button></div><a class="smart-install-url" href="${FORMAL_URL}">${FORMAL_URL}</a>`;
    setPrimary(false);
    bindChromeActions();
  }
  function androidSteps() {
    return `<div class="smart-install-steps"><div class="smart-install-step"><i>1</i><span><strong>使用 Chrome 開啟本站</strong><small>若沒有網址列或右上角「⋮」，您可能仍在 Google 搜尋 App 或其他內建瀏覽器，請先按「使用 Chrome 開啟」。</small></span></div><div class="smart-install-step"><i>2</i><span><strong>點 Chrome 右上角「⋮」</strong><small>選擇「安裝應用程式」或「加入主畫面」；名稱可能因版本不同。</small></span></div><div class="smart-install-step"><i>3</i><span><strong>依系統提示確認安裝</strong><small>系統安裝確認視窗由瀏覽器顯示，本站不會模擬或強制安裝。</small></span></div></div><img class="smart-install-visual" src="./images/install-guide-android.svg" alt="Android Chrome 安裝三步驟操作示意，非實機截圖。"><p class="smart-install-figure-note">操作示意，非實機截圖。</p>`;
  }
  function openGuide(kind) {
    const title = $('#smart-install-title'), body = $('#smart-install-body');
    if (!title || !body) return;
    currentView = `guide-${kind}`;
    setPrimary(false);
    if (kind === 'ios') {
      title.textContent = 'iPhone 安裝教學';
      body.innerHTML = `${iosSafari ? '<p>請在 Safari 點選分享，再選擇「加入主畫面」。</p>' : `<div class="ios-safari-icon">${safariIcon(88)}<strong>Safari</strong></div><p><strong>請使用 Safari 安裝。</strong></p><div class="smart-install-actions"><button type="button" class="smart-install-primary" id="smart-install-open-safari">開啟 Safari</button></div><p>點一下，嘗試直接開啟 Safari。</p><p>如果沒有成功開啟，請使用下方方式。</p><div class="smart-install-actions"><button type="button" class="smart-install-secondary" id="smart-install-copy-ios">複製安裝網址</button></div><p class="smart-install-status ios-copy-status" id="smart-install-ios-status" role="status" aria-live="polite"></p><label>完整網址<textarea id="smart-install-ios-url" class="ios-install-url" readonly rows="2" aria-label="可手動選取的安裝網址">${FORMAL_URL}</textarea></label><div class="smart-install-steps"><div class="smart-install-step"><i>1</i><strong>回到手機主畫面</strong></div><div class="smart-install-step"><i>2</i><span><strong>找到 Safari 並開啟</strong>${safariIcon(44)}<small>藍色指南針圖示</small></span></div><div class="smart-install-step"><i>3</i><strong>貼上網址並前往</strong></div><div class="smart-install-step"><i>4</i><strong>點選分享</strong></div><div class="smart-install-step"><i>5</i><strong>加入主畫面</strong></div></div>`}<img class="smart-install-visual" src="./images/install-guide-iphone.webp" alt="媽祖智慧打卡 iPhone 安裝教學：從 LINE 連結以 Safari 開啟，點分享、加入主畫面，最後按加入。">`;
      $('#smart-install-open-safari')?.addEventListener('click', () => { window.location.href = 'x-safari-https://mazucheckinapp-afk.github.io/mazu-checkin/'; });
      $('#smart-install-copy-ios')?.addEventListener('click', copyIosUrl);
    } else if (kind === 'android') {
      title.textContent = 'Android 安裝方式';
      body.innerHTML = `<p>Chrome 尚未提供系統安裝提示時，可依下列步驟完成安裝。</p>${androidSteps()}<div class="smart-install-actions"><button type="button" class="smart-install-primary" id="smart-install-open-chrome">使用 Chrome 開啟</button><button type="button" class="smart-install-secondary" id="smart-install-copy">複製網站網址</button><button type="button" class="smart-install-secondary" id="smart-install-continue">稍後再說，繼續使用網頁版</button></div><a class="smart-install-url" href="${FORMAL_URL}">${FORMAL_URL}</a>`;
      bindChromeActions();
    } else if (kind === 'inapp') {
      renderChromeGuide();
    } else {
      title.textContent = '安裝說明';
      body.innerHTML = '<p>支援安裝的瀏覽器會提供系統確認；其他瀏覽器仍可直接使用本站。</p>';
    }
    showDialog();
  }
  async function requestNativeInstall() {
    if (!deferredPrompt || pending || standalone()) return false;
    const event = deferredPrompt;
    deferredPrompt = null;
    pending = true;
    sync();
    try {
      await event.prompt();
      const result = await event.userChoice;
      if (result?.outcome === 'accepted') setStatus('已接受系統安裝提示，請依系統步驟完成。');
      else openGuide(android ? 'android' : 'other');
      return result?.outcome === 'accepted';
    } catch (_) {
      openGuide(android ? 'android' : 'other');
      setStatus('暫時無法開啟系統安裝，請依備援說明操作。');
      return false;
    } finally {
      pending = false;
      sync();
    }
  }
  function primaryAction() {
    if (deferredPrompt) return requestNativeInstall();
    if (ios) return openGuide('ios');
    if (android && (embeddedHint || !chromeLike)) { renderChromeGuide(); return showDialog(); }
    return openGuide(android ? 'android' : 'other');
  }
  function renderWelcome() {
    const title = $('#smart-install-title'), body = $('#smart-install-body');
    if (!title || !body) return;
    currentView = 'welcome';
    title.textContent = '媽祖智慧打卡';
    body.innerHTML = '<p>安裝到手機主畫面，巡禮時更容易開啟本站。</p><div class="smart-install-perks"><span>免下載商店 App</span><span>保留本機資料</span><span>可隨時使用網頁</span></div>';
    setPrimary(true, deferredPrompt ? '立即安裝媽祖打卡' : '查看安裝方式');
  }
  function syncGuide() {
    const guide = $('#smart-install-guide'), summary = $('#smart-install-guide-summary'), button = $('#smart-install-guide-button');
    if (!guide || !summary || !button) return;
    guide.hidden = standalone();
    if (standalone()) return;
    if (deferredPrompt) { summary.textContent = '此瀏覽器已提供直接安裝功能。'; button.textContent = '立即安裝媽祖打卡'; }
    else if (ios) { summary.textContent = 'iPhone／iPad 請以 Safari 的分享選單選擇「加入主畫面」。'; button.textContent = '查看 iPhone 安裝教學'; }
    else if (android && (embeddedHint || !chromeLike)) { summary.textContent = '目前未取得直接安裝功能；可主動使用 Chrome 開啟，或複製網址。'; button.textContent = '使用 Chrome 開啟'; }
    else if (android) { summary.textContent = 'Chrome 尚未提供系統安裝提示時，可查看手動安裝說明。'; button.textContent = '查看 Android 安裝說明'; }
    else { summary.textContent = '支援安裝的瀏覽器會提供系統確認；其他瀏覽器仍可直接使用本站。'; button.textContent = '查看安裝說明'; }
  }
  function sync() {
    const button = $('#install');
    if (!button) return;
    const active = standalone();
    button.hidden = false;
    button.disabled = pending;
    button.classList.add('is-smart-install');
    button.innerHTML = active
      ? '<span aria-hidden="true">📝</span>朝聖問卷'
      : `<span aria-hidden="true">📱</span>${deferredPrompt ? '立即安裝媽祖打卡' : '安裝 App'}`;
    syncGuide();
    const dialog = $('#smart-install-dialog');
    if (dialog?.open && deferredPrompt && ['welcome', 'chrome-guide', 'guide-android'].includes(currentView)) renderWelcome();
  }
  function createUi() {
    document.head.insertAdjacentHTML('beforeend', '<style>.ios-safari-icon{display:grid;justify-items:center;gap:4px;margin:12px auto;color:#923b37}.ios-install-url{box-sizing:border-box;display:block;width:100%;margin:8px 0;padding:10px;border:1px solid #c78b7a;border-radius:10px;font:inherit;font-size:13px;resize:none;overflow-wrap:anywhere;white-space:normal;user-select:text;-webkit-user-select:text}.ios-copy-status{color:#20723d!important;white-space:pre-line}.smart-install-step svg{display:block;margin-top:6px}</style>');
    document.head.insertAdjacentHTML('beforeend', `<style id="smart-install-style">${styles}</style>`);
    document.body.insertAdjacentHTML('beforeend', `<dialog class="smart-install-dialog" id="smart-install-dialog" aria-labelledby="smart-install-title"><section class="smart-install-card"><button class="smart-install-close" id="smart-install-close" type="button" aria-label="關閉安裝說明">×</button><h2 id="smart-install-title">媽祖智慧打卡</h2><div id="smart-install-body"><p>安裝到手機主畫面，巡禮時更容易開啟本站。</p></div><div class="smart-install-actions"><button class="smart-install-primary" id="smart-install-primary" type="button">查看安裝方式</button><button class="smart-install-secondary" id="smart-install-later" type="button">稍後再說</button></div><p class="smart-install-status" id="smart-install-status" role="status" aria-live="polite"></p></section></dialog>`);
    const guideHost = $('#mobileUseCard');
    const legacyAndroidHeading = [...(guideHost?.querySelectorAll('h3') || [])].find(node => node.textContent === 'Android 安裝方式');
    if (legacyAndroidHeading) { legacyAndroidHeading.hidden = true; legacyAndroidHeading.nextElementSibling.hidden = true; }
    guideHost?.insertAdjacentHTML('beforeend', `<section class="smart-install-guide" id="smart-install-guide" hidden aria-label="安裝說明"><h3>📱 安裝到手機主畫面</h3><p id="smart-install-guide-summary"></p><button type="button" id="smart-install-guide-button">查看安裝說明</button><p class="smart-install-note">建議首次使用前完成安裝，並固定使用同一個瀏覽器或已安裝的 App，以保留您的巡禮紀錄。</p></section>`);
    $('#install')?.addEventListener('click', () => {
      opener = $('#install');
      if (standalone()) {
        window.mazuPilgrimage?.openPilgrimageSurvey?.(opener);
        return;
      }
      primaryAction();
    });
    $('#smart-install-guide-button')?.addEventListener('click', () => { opener = $('#smart-install-guide-button'); primaryAction(); });
    $('#smart-install-primary')?.addEventListener('click', primaryAction);
    $('#smart-install-close')?.addEventListener('click', closeDialog);
    $('#smart-install-later')?.addEventListener('click', () => { try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_) {} closeDialog(); });
    $('#smart-install-dialog')?.addEventListener('close', () => opener?.focus());
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closeDialog(); });
  }
  // Listener intentionally precedes DOMContentLoaded so a valid event is never lost.
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    if (standalone()) return;
    deferredPrompt = event;
    sync();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    closeDialog();
    sync();
    if ($('#appStatus')) $('#appStatus').textContent = '瀏覽器已回報安裝完成，可從主畫面開啟。';
  });
  document.addEventListener('DOMContentLoaded', () => {
    createUi();
    sync();
    const params = new URLSearchParams(location.search);
    if (!standalone() && (params.get('install') === '1' || location.hash === '#install-guide')) $('#smart-install-guide')?.scrollIntoView({ block: 'center' });
    if (mobile && !standalone() && params.get('install') !== '1') window.setTimeout(() => {
      try { if (localStorage.getItem(STORAGE_KEY)) return; } catch (_) {}
      renderWelcome();
      showDialog();
    }, 700);
    const mode = window.matchMedia('(display-mode: standalone)');
    if (mode.addEventListener) mode.addEventListener('change', sync);
  });
})();
