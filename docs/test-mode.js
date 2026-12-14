(() => {
  'use strict';
  const pointId = 'test_point_36_jiadong_tianhou';
  let point, mode = false, watchId = null, state, lastPosition, record;
  const $ = id => document.getElementById(id);
  const chars = text => Array.from(String(text || ''));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
  const stop = () => { if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; state?.reset(); };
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
    host.innerHTML = `<p class="chip">${mode ? '🧪 測試模式已啟用' : '測試模式未啟用'}</p><p class="muted">${status}</p><p class="muted">${esc(point.address)}</p><div class="actions"><button type="button" id="testModeToggle">${mode ? '離開測試模式' : '進入實地測試模式'}</button>${mode ? '<button type="button" id="testCheckin">測試拍照打卡</button>' : ''}</div>${record ? `<div class="notice"><strong>測試印章：已取得</strong><br>測試紀錄：${new Date(record.time).toLocaleString('zh-TW')}<br>${record.reflection ? esc(chars(record.reflection).slice(0,16).join('')) + (chars(record.reflection).length>16?'…':'') : '未填心得'}<div class="actions"><button type="button" id="testShare">產生測試分享圖卡</button><button type="button" id="testClear">清除測試紀錄</button></div></div>` : ''}`;
    $('testModeToggle').onclick = toggle;
    $('testCheckin')?.addEventListener('click', openCheckin);
    $('testClear')?.addEventListener('click', clear);
    $('testShare')?.addEventListener('click', share);
  }
  async function toggle() { mode = !mode; stop(); window.mazuAudio?.stop(); if (mode) { state = window.mazuGpsStateMachine.create(); startWatch(); } render(); }
  function startWatch() {
    if (!navigator.geolocation) return;
    watchId = navigator.geolocation.watchPosition(position => {
      lastPosition = position; const result = state.process(position, [point]);
      if (result.reminders.length) { $('appStatus').textContent = '🧪 測試提醒：已進入賴家村天后宮300公尺範圍；50公尺內可測試打卡。'; window.mazuAudio?.playArrival().catch(() => {}); }
    }, () => { $('appStatus').textContent = '測試模式無法取得定位。'; }, { enableHighAccuracy:true, maximumAge:0, timeout:15000 });
  }
  function dialog() {
    let d = $('testPointDialog'); if (d) return d;
    d = document.createElement('dialog'); d.id = 'testPointDialog'; d.className = 'sheet'; document.body.append(d); return d;
  }
  function openCheckin() {
    const d = dialog(); d.innerHTML = '<form method="dialog" id="testPointForm"><h2>🧪 賴家村天后宮測試打卡</h2><p class="muted">需在50公尺內、精度≤30公尺、定位資料≤30秒。此為專題測試紀錄。</p><label>測試照片<input required type="file" accept="image/*" id="testPhoto"></label><label>旅遊心得（選填，最多1,000字）<textarea id="testReflection" maxlength="1000"></textarea></label><p id="testCount" class="muted">0／1000 字</p><p id="testStatus" role="status"></p><button type="submit">儲存測試打卡</button><button type="button" class="secondary" id="testCancel">取消</button></form>'; d.showModal();
    $('testReflection').oninput = e => $('testCount').textContent = chars(e.target.value).length + '／1000 字';
    $('testCancel').onclick = () => d.close(); $('testPointForm').onsubmit = save;
  }
  async function save(event) {
    event.preventDefault(); const file = $('testPhoto').files[0]; if (!file) return;
    try {
      const position = lastPosition || await new Promise((resolve,reject) => navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:15000}));
      const result = state.process(position,[point]); if (!result.valid || !result.inCheckinRange || result.inCheckinRange.point.id !== point.id) throw new Error('請在50公尺內，且定位精度與資料時效皆符合規則後再試。');
      const image = await new Promise((resolve,reject) => { const r=new FileReader(); r.onload=()=>resolve(r.result); r.onerror=()=>reject(new Error('照片讀取失敗')); r.readAsDataURL(file); });
      await window.mazuTestPoints.save({ pointId, isTestRecord:true, testLabel:'專題實地測試紀錄', name:point.name, alias:point.alias, time:new Date().toISOString(), reflection:$('testReflection').value, photo:image, verified:true, stamp:{ type:'test-only', label:'賴家村天后宮測試印章' } });
      record = await testRecord(); $('testPointDialog').close(); $('appStatus').textContent='🧪 測試打卡完成，已取得測試印章。'; render();
    } catch (error) { $('testStatus').textContent = error.message || '測試打卡失敗。'; }
  }
  async function clear() { if (!window.confirm('僅刪除賴家村天后宮測試紀錄；正式35站資料不會變更。是否繼續？')) return; await window.mazuTestPoints.clear(pointId); record=null; render(); }
  async function share() { const c=document.createElement('canvas'); c.width=1080;c.height=1350;const x=c.getContext('2d'); x.fillStyle='#9b3c39';x.fillRect(0,0,1080,1350);x.fillStyle='#fff8f1';x.font='bold 60px sans-serif';x.fillText('大甲媽祖智慧打卡',90,140);x.font='bold 66px sans-serif';x.fillText('賴家村天后宮',90,250);x.font='bold 46px sans-serif';x.fillText('專題實地測試紀錄',90,330);window.mazuShare?.drawQr?.(x,820,1050,150);x.font='32px sans-serif';x.fillText(window.mazuShare?.siteUrl || 'https://mazucheckinapp-afk.github.io/mazu-checkin/',90,1190); const blob=await new Promise(r=>c.toBlob(r,'image/png')); const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mazu-test-point-share.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode) { stop(); window.mazuAudio?.stop(); } else if (mode && watchId===null) startWatch(); });
  window.addEventListener('beforeunload', stop);
  window.addEventListener('load', async () => { const r=await fetch('./test_points.json'); const data=await r.json(); point=(data.points||[]).find(p=>p.id===pointId && p.enabled); if (!point) return; record=await testRecord(); panel(); });
})();
