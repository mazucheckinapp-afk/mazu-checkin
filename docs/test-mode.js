(() => {
  'use strict';
  // Retained for historical reference; the field-test mode is retired.
  return;
  const pointId = 'test_point_36_jiadong_tianhou';
  let point, mode = false, state, lastPosition, record, trendEngine, readiness, session = 0, staleTimer = null, previewUrls = [], removedTestPhotos = new Set();
  const testPhotoVersions = new Map([[1, 0], [2, 0]]);
  const $ = id => document.getElementById(id);
  const chars = text => Array.from(String(text || ''));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
  function clearStaleTimer() { if (staleTimer) window.clearInterval(staleTimer); staleTimer = null; }
  function clearSession({ stopWatcher = false } = {}) {
    session += 1;
    clearStaleTimer();
    if (stopWatcher) window.mazuGpsCoordinator?.stop('test');
    lastPosition = null;
    state?.reset();
    trendEngine?.reset();
    $('testPointDialog')?.close();
  }
  const stop = () => { mode = false; window.mazuWakeLock?.stop('test'); clearSession({ stopWatcher: true }); };
  function startWakeLock() {
    if (window.mazuWakeLock) { window.mazuWakeLock.start('test'); return; }
    window.addEventListener('mazu-wake-lock-ready', () => { if (mode) window.mazuWakeLock?.start('test'); }, { once:true });
  }
  function startAudio() {
    window.mazuAudio?.initialize?.();
  }
  function checkFreshness() {
    if (!mode || !lastPosition || window.mazuGpsStateMachine?.validPosition(lastPosition)) return;
    lastPosition = null;
    trendEngine?.expire(Date.now(), state?.settings);
    render();
  }
  const testRecord = () => window.mazuTestPoints.list(pointId).then(rows => rows.sort((a,b) => String(b.time).localeCompare(String(a.time)))[0] || null);
  function panel() {
    const host = $('cards'); if (!host || $('testPointPanel')) return;
    const section = document.createElement('section'); section.id = 'testPointPanel'; section.className = 'card';
    section.innerHTML = '<h3>🧪 專題實地測試區</h3><p class="muted">賴家村天后宮（測試點）／順濟堂。測試資料獨立保存，不計入正式35站、印章或證書。</p><div id="testPointBody"></div>';
    host.after(section); render();
  }
  function render() {
    const host = $('testPointBody'); if (!host || !point) return;
    const status = mode ? '測試模式進行中：定位、提醒與紀錄只會寫入測試資料庫。' : '進入後才會啟用第36點的前景定位測試。';
    const valid = lastPosition && window.mazuGpsStateMachine?.validPosition(lastPosition);
    const distance = valid ? window.mazuGpsStateMachine.distanceMetres(lastPosition.coords, point) : null;
    const trend = valid ? trendEngine?.getState().trend || 'analysing' : 'waiting';
    const visual = window.mazuTrendEngine?.presentation(trend);
    const wake = window.mazuWakeLock?.status();
    const wakeControl = mode ? `<div class="notice"><strong>巡禮螢幕常亮</strong><br><small>保持畫面開啟，可能增加耗電。停止巡禮後自動解除。</small><br><button type="button" id="testWakeToggle">${wake?.userEnabled ? '關閉巡禮螢幕常亮' : '開啟巡禮螢幕常亮'}</button><br><small>${esc(wake?.message || '正在準備螢幕常亮功能。')}</small></div>` : '';
    const assistant = mode ? `<div class="notice test-assistant"><strong>🧪 測試巡禮助手</strong><br>目前直線距離：${window.mazuGpsStateMachine?.formatDistance(distance) || '等待有效定位'}<br>定位精度：${lastPosition ? Math.round(lastPosition.coords.accuracy) + 'm' : '尚未取得'}<br>${visual ? `<span class="trend-icon" style="color:${visual.color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">${visual.svg}</svg></span>${visual.label}` : '正在分析移動趨勢'}<br><small>實心圓點代表測試宮廟，箭頭代表距離變化，不是道路方向。</small></div>` : '';
    host.innerHTML = `<p class="chip">${mode ? '🧪 測試模式已啟用' : '測試模式未啟用'}</p><p class="muted">${status}</p><p class="muted">${esc(point.address)}</p>${assistant}${wakeControl}<div id="testReadiness"></div><div class="actions"><button type="button" id="testModeToggle">${mode ? '停止測試巡禮' : '開始測試巡禮'}</button>${mode ? '<button type="button" id="testCheckin">測試拍照打卡</button>' : ''}</div>${record ? `<div class="notice"><strong>測試印章：已取得</strong><br>測試紀錄：${new Date(record.time).toLocaleString('zh-TW')}<br>${record.reflection ? esc(chars(record.reflection).slice(0,16).join('')) + (chars(record.reflection).length>16?'…':'') : '未填心得'}<div class="actions"><button type="button" id="testShare">產生測試分享圖卡</button><button type="button" id="testClear">清除測試紀錄</button></div></div>` : ''}`;
    const readinessHost = $('testReadiness');
    if (mode && readinessHost && window.mazuReadiness) {
      readiness = window.mazuReadiness.create({ id:'testReadinessCard', owner:'test', getPosition:() => lastPosition, getRules:() => state?.settings, isActive:() => mode });
      readinessHost.append(readiness.element);
    } else readiness = null;
    $('testModeToggle').onclick = toggle;
    $('testCheckin')?.addEventListener('click', openCheckin);
    $('testClear')?.addEventListener('click', clear);
    $('testShare')?.addEventListener('click', share);
    $('testWakeToggle')?.addEventListener('click', () => window.mazuWakeLock?.setEnabled(!window.mazuWakeLock.status().userEnabled, 'test'));
  }
  async function toggle() {
    window.mazuAudio?.stop();
    if (mode) { stop(); render(); return; }
    mode = true;
    clearSession();
    state = window.mazuGpsStateMachine.create();
    trendEngine = window.mazuTrendEngine?.createTrendEngine();
    startAudio();
    startWakeLock();
    staleTimer = window.setInterval(checkFreshness, 1000);
    startWatch();
    render();
  }
  function startWatch() {
    if (!window.mazuGpsCoordinator) {
      $('appStatus').textContent = '正在準備測試定位服務，請稍候。';
      window.addEventListener('mazu-gps-coordinator-ready', () => { if (mode) startWatch(); }, { once: true });
      return;
    }
    window.mazuGpsCoordinator.start('test', {
      onPosition: position => { lastPosition = position; const result = state.process(position, [point]); trendEngine?.ingest(position, point, { rules: state.settings }); if (result.reminders.length) { $('appStatus').textContent = '🧪 測試提醒：已進入賴家村天后宮300公尺範圍；50公尺內可測試打卡。'; window.mazuAudio?.playArrival().catch(() => {}); } render(); },
      onError: () => { $('appStatus').textContent = '測試模式無法取得定位。'; trendEngine?.reset('waiting'); render(); },
      onPreempted: () => { mode = false; window.mazuWakeLock?.stop('test'); clearSession(); render(); }
    }, { enableHighAccuracy:true, maximumAge:0, timeout:15000 });
  }
  function dialog() {
    let d = $('testPointDialog'); if (d) return d;
    d = document.createElement('dialog'); d.id = 'testPointDialog'; d.className = 'sheet'; document.body.append(d); return d;
  }
  function selectedPhoto(slot) { return $(`testPhoto${slot}Camera`)?.files[0] || $(`testPhoto${slot}Album`)?.files[0]; }
  function clearPreviews() { previewUrls.forEach(URL.revokeObjectURL); previewUrls = []; }
  function updatePreviews() { clearPreviews(); [1,2].forEach(slot => { const preview=$(`testPreview${slot}`), state=$(`testPhotoState${slot}`), remove=document.querySelector(`[data-test-photo-remove="${slot}"]`), file=selectedPhoto(slot); preview.hidden=!file; if(file){const url=URL.createObjectURL(file);previewUrls.push(url);preview.src=url;state.textContent='已選擇新照片';}else{preview.removeAttribute('src');state.textContent='尚未選擇照片';}remove.hidden=!file; }); }
  function choosePhoto(slot, source) { if (!$(source).files[0]) return; $(source.endsWith('Camera')?`testPhoto${slot}Album`:`testPhoto${slot}Camera`).value=''; removedTestPhotos.delete(slot); testPhotoVersions.set(slot,(testPhotoVersions.get(slot)||0)+1); updatePreviews(); }
  function removePhoto(slot) { $(`testPhoto${slot}Camera`).value='';$(`testPhoto${slot}Album`).value='';removedTestPhotos.add(slot);testPhotoVersions.set(slot,(testPhotoVersions.get(slot)||0)+1);updatePreviews(); }
  function openCheckin() {
    removedTestPhotos = new Set(); [1,2].forEach(slot=>testPhotoVersions.set(slot,(testPhotoVersions.get(slot)||0)+1));
    const d = dialog(); d.innerHTML = '<form method="dialog" id="testPointForm"><h2>🧪 賴家村天后宮測試打卡</h2><p class="muted">需在50公尺內、精度≤30公尺、定位資料≤30秒。此為專題測試紀錄。</p><div class="photo-fields"><section class="photo-slot"><strong>第一張照片（必填）</strong><div class="photo-actions"><button type="button" class="photo-action" data-test-photo-trigger="testPhoto1Camera">📷 立即拍照</button><button type="button" class="photo-action" data-test-photo-trigger="testPhoto1Album">🖼️ 從相簿選擇</button></div><input class="photo-file-input" type="file" accept="image/*" capture="environment" id="testPhoto1Camera" tabindex="-1"><input class="photo-file-input" type="file" accept="image/*" id="testPhoto1Album" tabindex="-1"><div class="photo-preview"><img id="testPreview1" alt="第一張測試照片預覽" hidden><p id="testPhotoState1" class="photo-preview-state">尚未選擇照片</p><button type="button" class="photo-remove" data-test-photo-remove="1" hidden>🗑️ 刪除這張照片</button></div></section><section class="photo-slot"><strong>第二張照片（選填）</strong><div class="photo-actions"><button type="button" class="photo-action" data-test-photo-trigger="testPhoto2Camera">📷 立即拍照</button><button type="button" class="photo-action" data-test-photo-trigger="testPhoto2Album">🖼️ 從相簿選擇</button></div><input class="photo-file-input" type="file" accept="image/*" capture="environment" id="testPhoto2Camera" tabindex="-1"><input class="photo-file-input" type="file" accept="image/*" id="testPhoto2Album" tabindex="-1"><div class="photo-preview"><img id="testPreview2" alt="第二張測試照片預覽" hidden><p id="testPhotoState2" class="photo-preview-state">尚未選擇照片</p><button type="button" class="photo-remove" data-test-photo-remove="2" hidden>🗑️ 刪除這張照片</button></div></section></div><section class="reflection-card"><label>旅遊心得（選填，最多1,000字）<textarea id="testReflection" maxlength="1000"></textarea></label><p id="testCount" class="muted">0／1000 字</p></section><p id="testStatus" role="status"></p><button type="submit">儲存測試打卡</button><button type="button" class="secondary" id="testCancel">取消</button></form>'; document.documentElement.classList.add('checkin-dialog-open'); document.body.classList.add('checkin-dialog-open'); d.showModal();
    $('testReflection').oninput = e => $('testCount').textContent = chars(e.target.value).length + '／1000 字';
    const dialogSession = session;
    d.querySelectorAll('[data-test-photo-trigger]').forEach(button=>button.onclick=()=>$(button.dataset.testPhotoTrigger).click());
    d.querySelectorAll('[data-test-photo-remove]').forEach(button=>button.onclick=()=>removePhoto(Number(button.dataset.testPhotoRemove)));
    [1,2].forEach(slot=>{ $(`testPhoto${slot}Camera`).onchange=()=>choosePhoto(slot,`testPhoto${slot}Camera`);$(`testPhoto${slot}Album`).onchange=()=>choosePhoto(slot,`testPhoto${slot}Album`); });
    $('testCancel').onclick = () => d.close(); $('testPointForm').onsubmit = event => save(event, dialogSession);
    d.onclose = () => { clearPreviews(); document.documentElement.classList.remove('checkin-dialog-open'); document.body.classList.remove('checkin-dialog-open'); };
  }
  async function save(event, dialogSession) {
    event.preventDefault(); const snapshots=[1,2].map(slot=>({slot,file:selectedPhoto(slot),version:testPhotoVersions.get(slot)})); if (!snapshots[0].file) { $('testStatus').textContent = '請先立即拍照或從相簿選擇第一張有效照片。'; return; }
    try {
      if (!mode || dialogSession !== session) throw new Error('測試巡禮已結束，請重新開始後再打卡。');
      const position = await new Promise((resolve,reject) => navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:15000}));
      const result = state.process(position,[point]); if (!result.valid || !result.inCheckinRange || result.inCheckinRange.point.id !== point.id) throw new Error('請在50公尺內，且定位精度與資料時效皆符合規則後再試。');
      const photos = await Promise.all(snapshots.map(async item => { if(!item.file)return null;const photo=await window.mazuPilgrimage?.preparePhoto?.(item.file);if(!photo)throw new Error('照片處理服務尚未準備完成，請稍候再試。');return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('照片讀取失敗'));r.readAsDataURL(photo);}); }));
      if (snapshots.some(item=>testPhotoVersions.get(item.slot)!==item.version)) throw new Error('照片已變更，請確認預覽後再儲存。');
      if (!mode || dialogSession !== session) throw new Error('測試巡禮已結束，未寫入測試紀錄。');
      const keptPhotos=photos.filter(Boolean); const recordId = await window.mazuTestPoints.save({ pointId, isTestRecord:true, testLabel:'專題實地測試紀錄', name:point.name, alias:point.alias, time:new Date().toISOString(), reflection:$('testReflection').value, photo:keptPhotos[0], photos:keptPhotos, verified:true, stamp:{ type:'test-only', label:'賴家村天后宮測試印章' } });
      if (!mode || dialogSession !== session) { await window.mazuTestPoints.remove(recordId); throw new Error('測試巡禮已結束，已撤回過時測試紀錄。'); }
      record = await testRecord(); $('testPointDialog').close(); $('appStatus').textContent='🧪 測試打卡完成，已取得測試印章。'; render();
    } catch (error) { const status = $('testStatus'); if (status) status.textContent = error.message || '測試打卡失敗。'; }
  }
  async function clear() { if (!window.confirm('僅刪除賴家村天后宮測試紀錄；正式35站資料不會變更。是否繼續？')) return; await window.mazuTestPoints.clear(pointId); record=null; render(); }
  async function share() { const c=document.createElement('canvas'); c.width=1080;c.height=1350;const x=c.getContext('2d'); x.fillStyle='#9b3c39';x.fillRect(0,0,1080,1350);x.fillStyle='#fff8f1';x.font='bold 60px sans-serif';x.fillText('媽祖智慧打卡',90,140);x.font='bold 66px sans-serif';x.fillText('賴家村天后宮',90,250);x.font='bold 46px sans-serif';x.fillText('專題實地測試紀錄',90,330);window.mazuShare?.drawQr?.(x,820,1050,150);x.font='32px sans-serif';x.fillText(window.mazuShare?.siteUrl || 'https://mazucheckinapp-afk.github.io/mazu-checkin/',90,1190); const blob=await new Promise(r=>c.toBlob(r,'image/png')); const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mazu-test-point-share.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
  window.addEventListener('beforeunload', stop);
  window.addEventListener('mazu-wake-lock-state', () => {
    if (!mode) return;
    readiness?.refresh();
    const button = $('testWakeToggle'); const wake = window.mazuWakeLock?.status();
    if (button) button.textContent = wake?.userEnabled ? '關閉巡禮螢幕常亮' : '開啟巡禮螢幕常亮';
  });
  document.addEventListener('mazu-audio-status', () => readiness?.refresh());
  document.addEventListener('mazu-audio-settings', () => readiness?.refresh());
  window.addEventListener('load', async () => { const r=await fetch('./test_points.json'); const data=await r.json(); point=(data.points||[]).find(p=>p.id===pointId && p.enabled); if (!point) return; record=await testRecord(); panel(); });
})();
