(() => {
  'use strict';
  const executingVersion = '1.9.1';
  const localVersion = document.querySelector('meta[name="mazu-build-version"]')?.content || null;
  const localCache = document.querySelector('meta[name="mazu-build-cache"]')?.content || null;
  const state = { registration: null, version: null, controller: null, status: '正在確認版本資訊…', lastCheckAt: 0, promptedVersion: null, reloadRequested: false, checkInProgress: false, checkAgain: false, waitReady: false };
  let activeWrites=0;
  if (typeof IDBDatabase !== 'undefined') {
    const originalTransaction=IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction=function(...args) {
      const transaction=originalTransaction.apply(this,args);
      if(transaction.mode==='readwrite'||transaction.mode==='versionchange') {
        activeWrites++;
        const finished=()=>{ activeWrites=Math.max(0,activeWrites-1); };
        transaction.addEventListener('complete',finished,{once:true});
        transaction.addEventListener('abort',finished,{once:true});
      }
      return transaction;
    };
  }
  const promptKey = 'mazu-update-prompted-v1';
  const promptIdentity = version => JSON.stringify([version.version, version.cacheVersion]);
  function rememberedPrompt() { try { return sessionStorage.getItem(promptKey); } catch { return null; } }
  function rememberPrompt(value) { try { sessionStorage.setItem(promptKey, value); } catch { /* Storage may be unavailable. */ } }
  function isNewer(candidate, current) {
    const parse = value => /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(value || '');
    const a = parse(candidate), b = parse(current);
    if (!a || !b) return false;
    for (let i = 1; i <= 3; i++) { const difference = Number(a[i]) - Number(b[i]); if (difference) return difference > 0; }
    if (!a[4] || !b[4]) return Boolean(b[4] && !a[4]);
    const x=a[4].split('.'), y=b[4].split('.');
    for (let i=0; i<Math.max(x.length,y.length); i++) {
      if (x[i] === undefined) return false;
      if (y[i] === undefined) return true;
      if (x[i] === y[i]) continue;
      const xn=/^\d+$/.test(x[i]), yn=/^\d+$/.test(y[i]);
      if (xn && yn) return BigInt(x[i]) > BigInt(y[i]);
      if (xn !== yn) return !xn;
      return x[i] > y[i];
    }
    return false;
  }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render() {
    const fields = { updateStatus: state.status, updateLocal: localVersion ? `V${localVersion}` : '尚未確認', updateRemote: state.version ? `V${state.version.version}` : '尚未確認', updateController: state.controller ? `V${state.controller.version}（${state.controller.cache}）` : '尚未確認', updatePromptStatus: state.status };
    for (const [id, value] of Object.entries(fields)) { const el = document.getElementById(id); if (el) el.textContent = value; }
    const busy = state.checkInProgress || state.reloadRequested || Boolean(state.registration?.installing);
    for (const actions of document.querySelectorAll('.update-actions')) {
      const check = actions.querySelector('[data-check-update]');
      const apply = actions.querySelector('[data-apply-update]');
      const later = actions.querySelector('[data-later-update]');
      check.hidden = busy || state.waitReady;
      check.textContent = state.status.includes('重試') || state.status.includes('無法確認') ? '重新檢查更新' : '檢查是否有新版本';
      apply.hidden = later.hidden = busy || !state.waitReady;
    }
    document.dispatchEvent(new CustomEvent('mazu-update-status', {detail:{...state}}));
  }
  function status(value) { state.status = value; render(); }
  function isBusy() { return Boolean(activeWrites || window.mazuAnnualAlbumBusy?.() || window.mazuJourneyUIBusy?.() || window.mazuStoryBusy?.() || window.mazuAnnualLifecycleBusy?.() || window.mazuPilgrimage?.getState?.().touring || [...document.querySelectorAll('dialog[open]:not(#updateModal)')].some(dialog => dialog.id !== 'infoModal' || !dialog.querySelector('[data-about-apply]')) || [...document.querySelectorAll('input[type=file]')].some(input => input.files?.length)); }
  function aboutHtml() {
    return `<h3>媽祖智慧打卡</h3><p>《媽祖智慧打卡》是學生專題，參考大甲媽祖遶境行程規劃平日文化巡禮，並非鎮瀾宮或其他宮廟推出的官方服務。</p><p>本系統以手機 PWA 方式提供宮廟探索、個人巡禮紀錄、拍照打卡與數位巡禮紀念章功能，可從瀏覽器安裝至手機主畫面使用。</p><h3>目前版本</h3><h3>${esc(state.version?.title || "")}</h3><p>${esc(state.version?.name || "")}</p><p>${esc(state.version?.intro || "")}</p><p>目前執行版本：<span id="updateLocal">${esc(localVersion ? `V${localVersion}` : '尚未確認')}</span><br>最新發布版本：<span id="updateRemote">${esc(state.version ? `V${state.version.version}` : '尚未確認')}</span><br>控制中的 Service Worker：<span id="updateController">${esc(state.controller ? `V${state.controller.version}（${state.controller.cache}）` : '尚未確認')}</span><br>更新日期：${esc(state.version?.updatedAt || '—')}</p><p>本系統持續開發中，宮廟專屬數位巡禮紀念章將陸續更新。部分宮廟定位資料仍待驗證，實際遶境路線請以主辦單位公告為準。</p><p id="updateStatus" role="status">${esc(state.status)}</p><div class="update-actions"><button type="button" data-check-update>檢查是否有新版本</button><button type="button" data-apply-update data-about-apply hidden>立即更新・點亮希望</button><button type="button" data-later-update hidden>稍後更新</button></div><h3>開發原則</h3><p>保留既有美術、導覽與宮廟站點，採用本機優先的資料保存方式；不需下載 App，也不提供 App Store 或 Google Play 上架版本。</p>`;
  }
  function queryWorker(worker, type) {
    return new Promise(resolve => {
      if (!worker) return resolve(null);

      const channel = new MessageChannel(); const timer = setTimeout(() => { channel.port1.close(); resolve(null); }, 1800);
      channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data); };
      try { worker.postMessage({type}, [channel.port2]); } catch (error) { clearTimeout(timer); resolve(null); }
    });
  }
  function showUpdatePrompt() {
    if (!state.waitReady || !state.registration?.waiting || !state.version || state.promptedVersion === promptIdentity(state.version) || rememberedPrompt() === promptIdentity(state.version) || isBusy() || document.querySelector('dialog[open]')) return;
    let dialog = document.getElementById('updateModal');
    if (!dialog) { dialog = document.createElement('dialog'); dialog.id='updateModal'; dialog.className='sheet info-sheet'; dialog.setAttribute('aria-labelledby','updateTitle'); document.body.append(dialog); }
    const changes = (state.version.changes || []).map(c => `<li>${esc(c)}</li>`).join('');
    dialog.innerHTML = `<h2 id="updateTitle">${esc(state.version.title || "發現新版本")}</h2><div class="info-body"><p>${esc(state.version.name || "V"+state.version.version)}</p><p>${esc(state.version.intro || "")}</p><h3>更新內容</h3><ul>${changes}</ul><p>請先儲存正在填寫的資料，更新不會清除本機紀錄。</p><p id="updatePromptStatus" role="status">${esc(state.status)}</p></div><div class="update-actions"><button type="button" data-check-update hidden>重新檢查更新</button><button type="button" data-apply-update>立即更新・點亮希望</button><button type="button" class="secondary" data-later-update>稍後更新</button></div>`;
    dialog.showModal(); render(); state.promptedVersion = promptIdentity(state.version); rememberPrompt(state.promptedVersion);
  }
  async function checkForUpdate({manual=false}={}) {
    if (state.checkInProgress) { if (manual) state.checkAgain=true; return; }
    if (!manual && Date.now()-state.lastCheckAt < 300000) return;
    state.checkInProgress=true; state.lastCheckAt=Date.now(); status('正在確認版本資訊…');
    try {
      const response = await fetch(`./version.json?t=${Date.now()}`, {cache:'no-store'});
      if (!response.ok) throw Error('network');
      const remote = await response.json();
      if (!remote.version || !remote.cacheVersion || !Array.isArray(remote.changes)) throw Error('invalid');
      state.version=remote;
      if (!state.registration) throw Error('registration');
      await state.registration.update();
      state.controller=await queryWorker(navigator.serviceWorker.controller,'GET_VERSION');
      const pending=await queryWorker(state.registration.waiting,'GET_VERSION');
      state.waitReady=Boolean(executingVersion===localVersion && state.controller?.version===localVersion && state.controller?.cache===localCache && state.controller?.coreComplete && pending?.coreComplete && pending.version===remote.version && pending.cache===remote.cacheVersion && isNewer(pending.version, localVersion));
      const match = executingVersion===localVersion && state.controller?.version===localVersion && state.controller?.cache===localCache && state.controller?.coreComplete && remote.version===localVersion && remote.cacheVersion===localCache;
      if (match) status('目前已是最新版本');
      else if (state.waitReady) { status('發現新版本'); showUpdatePrompt(); }
      else if (state.registration.waiting) status('更新尚未完成，請稍後重試');
      else if (state.registration.installing) status('正在下載並驗證更新');
      else status('更新尚未完成，請稍後重試');
    } catch { state.version=null; state.waitReady=false; status('無法確認最新版本，請檢查網路連線'); }
    finally { state.checkInProgress=false; render(); if (state.checkAgain) { state.checkAgain=false; setTimeout(() => checkForUpdate({manual:true}), 0); } }
  }
  function observe(registration) {
    state.registration=registration;
    const watch = worker => { if (!worker) return; worker.addEventListener('statechange', () => { if (worker.state==='installed') { status('正在下載並驗證更新'); setTimeout(() => checkForUpdate({manual:true}), 0); } else if (worker.state==='installing') status('正在下載並驗證更新'); else if (worker.state==='activating') status('正在套用更新'); else if (worker.state==='redundant') status('更新尚未完成，請稍後重試'); }); };
    registration.addEventListener('updatefound', () => watch(registration.installing)); watch(registration.installing);
  }
  async function applyUpdate() {
    if (state.reloadRequested || state.checkInProgress) return;
    if (isBusy()) return status('請先結束巡禮並完成或取消正在進行的操作，再進行更新。');
    const worker=state.registration?.waiting;
    if (!worker || !state.waitReady) { state.waitReady=false; return status('更新尚未完成，請稍後重試'); }
    const pending=await queryWorker(worker,'GET_VERSION');
    if (!pending?.coreComplete || pending.version!==state.version?.version || pending.cache!==state.version?.cacheVersion) { state.waitReady=false; return status('更新尚未完成，請稍後重試'); }
    if (isBusy()) return status('請先結束巡禮並完成或取消正在進行的操作，再進行更新。');
    state.reloadRequested=true; status('正在套用更新');
    const result=await queryWorker(worker,'SKIP_WAITING');
    if (!result?.accepted) { state.reloadRequested=false; if(result?.reason!=='multiple-windows') state.waitReady=false; status(result?.reason==='multiple-windows' ? '請先儲存資料並關閉其他開啟的頁面，再重新檢查。' : '更新尚未完成，請稍後重試'); }
    else setTimeout(() => { if (state.reloadRequested) { state.reloadRequested=false; status('更新尚未完成，請稍後重試'); } }, 10000);
  }
  function start() {
    if (!('serviceWorker' in navigator)) return status('無法確認最新版本，請檢查網路連線');
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (state.reloadRequested && !isBusy()) { state.reloadRequested=false; location.reload(); } else { state.reloadRequested=false; status('更新尚未完成，請儲存資料後重新開啟。'); } });
    navigator.serviceWorker.register('./sw.js').then(registration => {observe(registration); checkForUpdate();}).catch(() => status('無法確認最新版本，請檢查網路連線'));
    document.addEventListener('visibilitychange', () => {if (!document.hidden) checkForUpdate();});
    window.addEventListener('online', () => checkForUpdate({manual:true}));
    window.addEventListener('pagehide', () => {state.reloadRequested=false;});
    document.getElementById('modal')?.addEventListener('close', showUpdatePrompt);
    document.addEventListener('click', event => { if(event.target.closest('[data-info=about]')) render(); });
    document.addEventListener('click', event => {const button=event.target.closest('button'); if (!button) return; if (button.hasAttribute('data-check-update')) checkForUpdate({manual:true}); if (button.hasAttribute('data-apply-update')) applyUpdate(); if (button.hasAttribute('data-later-update')) {button.closest('dialog')?.close(); status('已選擇稍後更新');}});
  }
  window.mazuUpdate={aboutHtml,checkForUpdate,getState:()=>({...state})}; start();
})();
