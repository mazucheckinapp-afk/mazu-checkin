(() => {
  'use strict';

  const STORAGE_KEY = 'mazu-smart-install-v2-dismissed';
  const $ = (selector) => document.querySelector(selector);
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const line = /Line\//i.test(ua);
  const social = /Threads|FBAN|FBAV|FB_IAB|Instagram|MicroMessenger/i.test(ua);
  const inApp = line || social;
  const mobile = ios || android;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let deferredPrompt = null;
  let pending = false;
  let opener = null;

  const styles = `
    .smart-install-dialog{border:0;padding:0;background:transparent;max-width:min(520px,calc(100% - 24px));width:100%;border-radius:24px;box-shadow:0 20px 55px #28161373}.smart-install-dialog::backdrop{background:#28161392}.smart-install-card{position:relative;padding:26px 20px 20px;border-radius:24px;background:#fffaf6;color:#422d2b;text-align:center}.smart-install-card h2{margin:4px 38px 6px;font-size:23px;color:#923b37}.smart-install-card p{margin:7px 0;color:#806a60;line-height:1.6}.smart-install-close{position:absolute;top:10px;right:10px;width:40px;height:40px;border:0;border-radius:50%;background:#f1e2d8;color:#74463e;font-size:25px;line-height:1}.smart-install-perks{display:flex;justify-content:center;gap:7px;flex-wrap:wrap;margin:14px 0}.smart-install-perks span{padding:6px 10px;border-radius:999px;background:#fff0e2;color:#923b37;font-size:13px;font-weight:800}.smart-install-actions{display:grid;gap:9px;margin-top:15px}.smart-install-actions button{width:100%;min-height:48px;border:1px solid #a34740;border-radius:13px;padding:10px 14px;font:inherit;font-weight:800}.smart-install-primary{background:#a34740;color:#fff}.smart-install-secondary{background:#fff;color:#923b37}.smart-install-steps{text-align:left;display:grid;gap:10px;margin:17px 0}.smart-install-step{display:grid;grid-template-columns:40px 1fr;gap:10px;align-items:center;padding:11px;border-radius:15px;background:#fff3ea;color:#6f4d42}.smart-install-step i{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:#a34740;color:#fff;font-style:normal;font-size:18px;font-weight:900}.smart-install-step strong,.smart-install-step small{display:block}.smart-install-step small{margin-top:2px;color:#806a60;line-height:1.45}.smart-install-note{font-size:13px!important}.smart-install-url{display:block;margin-top:8px;color:#923b37;overflow-wrap:anywhere;font-size:12px}.smart-install-status{min-height:1.6em;font-size:13px!important;font-weight:700}.smart-install-guide{margin-top:16px;padding:14px;border:1px solid #f0dfd5;border-radius:15px;background:#fffdf9}.smart-install-guide h3{margin:0 0 7px;color:#923b37;font-size:16px}.smart-install-guide p{margin:5px 0;font-size:13px}.smart-install-guide button{margin-top:9px;border:1px solid #c78b7a;border-radius:10px;background:#fff;color:#923b37;padding:9px 11px;font:inherit;font-weight:800}.smart-install-visual{display:block;width:100%;height:auto;margin:14px auto 4px;border:1px solid #f0dfd5;border-radius:14px}.install.is-smart-install{display:inline-flex;align-items:center;gap:6px}.install[hidden]{display:none!important}@media(max-width:360px){.smart-install-card{padding:23px 14px 16px}.smart-install-card h2{font-size:21px}.smart-install-step{grid-template-columns:34px 1fr}.smart-install-step i{width:34px;height:34px}}@media(prefers-reduced-motion:reduce){.smart-install-dialog,*{scroll-behavior:auto!important;transition:none!important}}
  `;

  function installUrl() {
    const url = new URL(location.href);
    url.search = '?install=1';
    url.hash = 'install-guide';
    return url.href;
  }

  function socialName() {
    if (/Threads/i.test(ua)) return 'Threads';
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
    if (line) return 'LINE';
    return '社群 App';
  }

  function closeDialog() {
    const dialog = $('#smart-install-dialog');
    if (dialog?.open) dialog.close();
  }

  function setStatus(message) {
    const node = $('#smart-install-status');
    if (node) node.textContent = message;
  }

  function copyUrl() {
    const value = installUrl();
    const fallback = () => setStatus('無法自動複製，請長按下方網址後貼到 Safari 或 Chrome 的網址列。');
    if (!navigator.clipboard?.writeText) return fallback();
    navigator.clipboard.writeText(value).then(() => setStatus('安裝網址已複製；請在 Safari 或 Chrome 的網址列貼上開啟。'), fallback);
  }

  function openGuide(kind) {
    const title = $('#smart-install-title');
    const body = $('#smart-install-body');
    const primary = $('#smart-install-primary');
    const url = installUrl();
    primary.hidden = true;
    if (kind === 'ios') {
      title.textContent = '加入主畫面，只要三步';
      body.innerHTML = `<p>Safari 的系統功能需要由您親自完成；本站不會自動安裝。</p><div class="smart-install-steps"><div class="smart-install-step"><i>1</i><span><strong>用 Safari 開啟本站</strong><small>社群 App 內建瀏覽器無法可靠完成安裝。</small></span></div><div class="smart-install-step"><i>2</i><span><strong>點選分享圖示</strong><small>方框向上箭頭；部分版本需先打開頁面選單。</small></span></div><div class="smart-install-step"><i>3</i><span><strong>選擇「加入主畫面」</strong><small>若看見「打開為網頁 App」，請開啟後再按加入。</small></span></div></div><img class="smart-install-visual" src="./images/install-guide-iphone.png" alt="大甲媽祖智慧打卡 iPhone 安裝教學：從 LINE 連結以 Safari 開啟，點分享、加入主畫面，最後按加入。">`;
    } else if (kind === 'android') {
      title.textContent = 'Android 安裝方式';
      body.innerHTML = `<p>此瀏覽器目前沒有提供系統安裝提示，仍可由選單完成安裝。</p><div class="smart-install-steps"><div class="smart-install-step"><i>1</i><span><strong>使用 Chrome 開啟本站</strong><small>建議避免社群 App 內建瀏覽器。</small></span></div><div class="smart-install-step"><i>2</i><span><strong>打開瀏覽器選單</strong><small>通常是右上角的三點選單。</small></span></div><div class="smart-install-step"><i>3</i><span><strong>選擇「安裝應用程式」或「加入主畫面」</strong><small>名稱會因 Android 與瀏覽器版本而不同。</small></span></div></div>`;
    } else if (kind === 'inapp') {
      title.textContent = '先改用外部瀏覽器開啟';
      body.innerHTML = `<p>您目前可能在 ${socialName()} 的內建瀏覽器。請從選單尋找「在瀏覽器開啟」或「以 Safari／Chrome 開啟」；不同版本名稱略有不同。</p><div class="smart-install-steps"><div class="smart-install-step"><i>1</i><span><strong>打開 ${socialName()} 選單</strong><small>尋找外部瀏覽器開啟選項。</small></span></div><div class="smart-install-step"><i>2</i><span><strong>用 Safari 或 Chrome 重新開啟</strong><small>再依該瀏覽器的安裝步驟操作。</small></span></div></div><button type="button" class="smart-install-secondary" id="smart-install-copy">複製安裝網址</button><a class="smart-install-url" href="${url}">${url}</a>`;
    } else {
      title.textContent = '安裝說明';
      body.innerHTML = `<p>支援安裝的瀏覽器會提供系統確認；其他瀏覽器仍可直接使用本站。</p>`;
    }
    $('#smart-install-copy')?.addEventListener('click', copyUrl);
    showDialog();
  }

  function showDialog() {
    const dialog = $('#smart-install-dialog');
    if (!dialog || standalone()) return;
    if (!dialog.open) dialog.showModal();
    $('#smart-install-close')?.focus();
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
      setStatus('暫時無法開啟系統安裝，請依手動說明操作。');
      return false;
    } finally {
      pending = false;
      sync();
    }
  }

  function primaryAction() {
    if (inApp) return openGuide('inapp');
    if (ios) return openGuide('ios');
    if (deferredPrompt) return requestNativeInstall();
    return openGuide(android ? 'android' : 'other');
  }

  function openWelcome() {
    const title = $('#smart-install-title');
    const body = $('#smart-install-body');
    const primary = $('#smart-install-primary');
    if (!title || !body || !primary) return;
    title.textContent = '大甲媽祖智慧打卡';
    body.innerHTML = '<p>安裝到手機主畫面，巡禮時更容易開啟本站。</p><div class="smart-install-perks"><span>免下載商店 App</span><span>保留本機資料</span><span>可隨時使用網頁</span></div>';
    primary.hidden = false;
    primary.textContent = '立即安裝／查看步驟';
    showDialog();
  }

  function sync() {
    const button = $('#install');
    if (!button) return;
    const active = standalone();
    button.hidden = active;
    button.disabled = pending;
    button.classList.add('is-smart-install');
    button.textContent = deferredPrompt && !inApp ? '＋ 安裝到手機主畫面' : '＋ 安裝與使用說明';
    const guide = $('#smart-install-guide');
    if (guide) guide.hidden = active;
  }

  function createUi() {
    document.head.insertAdjacentHTML('beforeend', `<style id="smart-install-style">${styles}</style>`);
    document.body.insertAdjacentHTML('beforeend', `<dialog class="smart-install-dialog" id="smart-install-dialog" aria-labelledby="smart-install-title"><section class="smart-install-card"><button class="smart-install-close" id="smart-install-close" type="button" aria-label="關閉安裝說明">×</button><h2 id="smart-install-title">大甲媽祖智慧打卡</h2><div id="smart-install-body"><p>安裝到手機主畫面，巡禮時更容易開啟本站。</p></div><div class="smart-install-actions"><button class="smart-install-primary" id="smart-install-primary" type="button">立即安裝／查看步驟</button><button class="smart-install-secondary" id="smart-install-later" type="button">稍後再說</button></div><p class="smart-install-status" id="smart-install-status" role="status" aria-live="polite"></p></section></dialog>`);
    const guideHost = $('#guide .card');
    guideHost?.insertAdjacentHTML('beforeend', `<section class="smart-install-guide" id="smart-install-guide" hidden aria-label="安裝說明"><h3>📱 安裝到手機主畫面</h3><p>Android 可使用 Chrome 的「安裝應用程式」；iPhone／iPad 請以 Safari 的分享選單選擇「加入主畫面」。社群 App 內建瀏覽器請先改用 Safari 或 Chrome。</p><button type="button" id="smart-install-guide-button">查看智慧安裝引導</button></section>`);
    $('#install')?.addEventListener('click', () => { opener = $('#install'); primaryAction(); });
    $('#smart-install-guide-button')?.addEventListener('click', () => { opener = $('#smart-install-guide-button'); primaryAction(); });
    $('#smart-install-primary')?.addEventListener('click', primaryAction);
    $('#smart-install-close')?.addEventListener('click', closeDialog);
    $('#smart-install-later')?.addEventListener('click', () => { try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_) {} closeDialog(); });
    $('#smart-install-dialog')?.addEventListener('close', () => opener?.focus());
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closeDialog(); });
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    if (inApp || standalone()) return;
    deferredPrompt = event;
    sync();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    closeDialog();
    sync();
    $('#appStatus') && ($('#appStatus').textContent = '瀏覽器已回報安裝完成，可從主畫面開啟。');
  });

  document.addEventListener('DOMContentLoaded', () => {
    createUi();
    sync();
    const params = new URLSearchParams(location.search);
    if (!standalone() && (params.get('install') === '1' || location.hash === '#install-guide')) {
      $('#smart-install-guide')?.scrollIntoView({ block: 'center' });
    }
    if (mobile && !standalone() && params.get('install') !== '1') {
      window.setTimeout(() => {
        try { if (localStorage.getItem(STORAGE_KEY)) return; } catch (_) {}
        openWelcome();
      }, 700);
    }
    const mode = window.matchMedia('(display-mode: standalone)');
    if (mode.addEventListener) mode.addEventListener('change', sync);
  });
})();
