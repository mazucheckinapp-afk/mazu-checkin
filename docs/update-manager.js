(() => {
  'use strict';

  const VERSION_URL = './version.json';
  const UPDATE_CHECK_INTERVAL = 5 * 60 * 1000;
  const state = {
    registration: null,
    version: null,
    status: '正在確認版本資訊…',
    lastCheckAt: 0,
    promptedVersion: null,
    reloadRequested: false,
    checkInProgress: false
  };

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function updateStatus(message) {
    state.status = message;
    const statusElement = document.getElementById('updateStatus');
    if (statusElement) statusElement.textContent = message;
    document.dispatchEvent(new CustomEvent('mazu-update-status', { detail: { ...state } }));
  }

  function isBusy() {
    const modal = document.getElementById('modal');
    return Boolean(modal?.open);
  }

  function aboutHtml() {
    const version = state.version;
    const versionText = version ? `v${escapeHtml(version.version)}` : '暫時無法取得';
    const dateText = version ? escapeHtml(version.updatedAt) : '—';
    return `<h3>媽祖智慧打卡</h3><p>《媽祖智慧打卡》是學生專題，參考大甲媽祖遶境行程規劃平日文化巡禮，並非鎮瀾宮或其他宮廟推出的官方服務。</p><p>本系統以手機 PWA 方式提供宮廟探索、個人巡禮紀錄、拍照打卡與數位巡禮紀念章功能，可從瀏覽器安裝至手機主畫面使用。</p><h3>目前版本</h3><p>V${escapeHtml(state.version.version)}<br>更新日期：${dateText}</p><p>本系統持續開發中，宮廟專屬數位巡禮紀念章將陸續更新。部分宮廟定位資料仍待驗證，實際遶境路線請以主辦單位公告為準。</p><p id="updateStatus" role="status">${escapeHtml(state.status)}</p><button type="button" data-check-update>檢查是否有新版本</button><h3>開發原則</h3><p>保留既有美術、導覽與宮廟站點，採用本機優先的資料保存方式；不需下載 App，也不提供 App Store 或 Google Play 上架版本。</p>`;
  }

  function ensureDialog() {
    let dialog = document.getElementById('updateModal');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'updateModal';
    dialog.className = 'sheet info-sheet';
    dialog.setAttribute('aria-labelledby', 'updateTitle');
    document.body.append(dialog);
    return dialog;
  }

  function showUpdatePrompt() {
    const waiting = state.registration?.waiting;
    if (!waiting || !state.version || state.promptedVersion === state.version.version || isBusy()) return;
    const dialog = ensureDialog();
    const changes = state.version.changes.map(change => `<li>${escapeHtml(change)}</li>`).join('');
    dialog.innerHTML = `<h2 id="updateTitle">發現新版本</h2><div class="info-body"><p>新版本：v${escapeHtml(state.version.version)}</p><h3>更新內容</h3><ul>${changes}</ul><p>更新前會保留本機的打卡紀錄、照片、心得、印章與巡禮進度。</p></div><button type="button" data-apply-update>立即更新</button><button type="button" class="secondary" data-later-update>稍後更新</button>`;
    state.promptedVersion = state.version.version;
    dialog.showModal();
    updateStatus(`已下載 v${state.version.version}，等待您確認更新。`);
  }

  async function loadVersion() {
    try {
      const response = await fetch(`${VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`版本資訊讀取失敗（${response.status}）`);
      const version = await response.json();
      if (!version.version || !version.updatedAt || !Array.isArray(version.changes) || !version.cacheVersion) {
        throw new Error('版本資訊格式不完整');
      }
      state.version = version;
      updateStatus(`目前使用版本：v${version.version}`);
      return version;
    } catch (error) {
      updateStatus(navigator.onLine ? '暫時無法檢查新版本，請稍後再試。' : '目前離線，將在恢復網路後再次檢查。');
      return null;
    }
  }

  async function checkForUpdate({ manual = false } = {}) {
    const now = Date.now();
    if (state.checkInProgress || (!manual && now - state.lastCheckAt < UPDATE_CHECK_INTERVAL)) return;
    state.checkInProgress = true;
    state.lastCheckAt = now;
    updateStatus(manual ? '正在檢查新版本…' : '正在背景確認版本…');
    await loadVersion();
    try {
      if (!state.registration) throw new Error('Service Worker 尚未準備完成');
      await state.registration.update();
      if (state.registration.waiting) {
        showUpdatePrompt();
      } else if (state.version) {
        updateStatus(`目前已是最新版本 v${state.version.version}。`);
      }
    } catch (error) {
      updateStatus(navigator.onLine ? '更新檢查失敗，請稍後再試。' : '目前離線，將在恢復網路後再次檢查。');
    } finally {
      state.checkInProgress = false;
    }
  }

  function observeRegistration(registration) {
    state.registration = registration;
    registration.addEventListener('updatefound', () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          loadVersion().then(showUpdatePrompt);
        }
      });
    });
    if (registration.waiting) showUpdatePrompt();
  }

  async function applyUpdate() {
    if (isBusy()) {
      updateStatus('目前正在填寫或處理打卡資料，請完成或取消後再更新。');
      return;
    }
    const waiting = state.registration?.waiting;
    if (!waiting) {
      updateStatus('新版尚未準備完成，請稍後再試。');
      return;
    }
    state.reloadRequested = true;
    updateStatus('正在套用新版本…');
    waiting.postMessage({ type: 'SKIP_WAITING' });
  }

  function start() {
    if (!('serviceWorker' in navigator)) {
      updateStatus('此瀏覽器不支援自動版本更新。');
      return;
    }
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!state.reloadRequested) return;
      state.reloadRequested = false;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js').then(registration => {
      observeRegistration(registration);
      checkForUpdate();
    }).catch(() => updateStatus('無法啟用離線快取與自動更新，請確認網路後再試。'));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkForUpdate();
    });
    window.addEventListener('online', () => checkForUpdate({ manual: true }));
    window.addEventListener('pagehide', () => { state.reloadRequested = false; });
    document.getElementById('modal')?.addEventListener('close', showUpdatePrompt);
    document.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-check-update')) checkForUpdate({ manual: true });
      if (button.hasAttribute('data-apply-update')) applyUpdate();
      if (button.hasAttribute('data-later-update')) {
        document.getElementById('updateModal')?.close();
        updateStatus('已選擇稍後更新；下次重新開啟系統時會再次提示。');
      }
    });
  }

  window.mazuUpdate = { aboutHtml, checkForUpdate, getState: () => ({ ...state }) };
  start();
})();
