(() => {
  const style = document.createElement('link');
  style.rel = 'stylesheet'; style.href = './pilgrimage-assistant.css';
  document.head.append(style);
  const OFFICIAL = 'https://mazucheckinapp-afk.github.io/mazu-checkin/';
  let targetId = '';
  let autoTargetId = '';
  let mode = 'auto';
  let lastError = '';
  let readiness;
  const trendEngine = window.mazuTrendEngine?.createTrendEngine();

  const formatDistance = value => window.mazuGpsStateMachine?.formatDistance?.(value) || '等待有效定位';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]));
  const taiwanClock = () => {
    const now = new Date();
    const civil = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
    try {
      return `${civil}｜農曆 ${new Intl.DateTimeFormat('zh-TW-u-ca-chinese', { timeZone: 'Asia/Taipei', month: 'long', day: 'numeric' }).format(now)}`;
    } catch { return `${civil}｜農曆資訊暫不可用`; }
  };
  const duration = ms => {
    const total = Math.max(0, Math.floor((ms || 0) / 1000));
    return `${String(Math.floor(total / 3600)).padStart(2, '0')}:${String(Math.floor(total % 3600 / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  };
  const valid = (position, rules) => window.mazuGpsStateMachine?.validPosition(position, Date.now(), rules);
  function state() { return window.mazuPilgrimage?.getState?.(); }
  function measurements(s) {
    if (!s?.lastPosition || !valid(s.lastPosition, s.rules)) return [];
    return s.temples.filter(item => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
      .map(temple => ({ temple, distance: window.mazuPilgrimage.distanceMetres(s.lastPosition.coords, temple) }))
      .sort((a, b) => a.distance - b.distance);
  }
  function resetTrend(status = 'analysing') { return trendEngine?.reset(status); }
  function trendPresentation(value) {
    const data = window.mazuTrendEngine?.presentation(value);
    return `<span class="trend-icon" style="color:${data.color}" role="img" aria-label="${data.label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${data.svg}</svg></span><span>${data.label}</span>`;
  }
  function ensureUi() {
    if (document.getElementById('assistant')) return;
    const panel = document.createElement('section');
    panel.id = 'assistant'; panel.className = 'panel'; panel.setAttribute('aria-labelledby', 'assistantTitle');
    panel.innerHTML = '<div class="section-head"><h2 id="assistantTitle">🧭 巡禮助手</h2><span class="muted">僅於前景協助定位</span></div><div id="assistantRoot" aria-live="polite"></div>';
    document.getElementById('records')?.before(panel);
    const nav = document.querySelector('.bottom');
    const button = document.createElement('button'); button.type = 'button'; button.dataset.panel = 'assistant'; button.innerHTML = '<span>🧭</span>巡禮助手';
    nav?.querySelector('[data-panel="explore"]')?.after(button);
  }
  function render() {
    ensureUi();
    const root = document.getElementById('assistantRoot'); const s = state();
    if (!root || !s) return;
    const measured = measurements(s); const auto = measured[0];
    if (mode === 'auto' && auto) {
      const current = measured.find(item => item.temple.id === autoTargetId);
      if (!current || auto.distance + 15 < current.distance) { if (autoTargetId !== auto.temple.id) resetTrend(); autoTargetId = auto.temple.id; }
    }
    const target = mode === 'locked' ? s.temples.find(item => item.id === targetId) : s.temples.find(item => item.id === autoTargetId);
    const distance = target && s.lastPosition && valid(s.lastPosition, s.rules) ? window.mazuPilgrimage.distanceMetres(s.lastPosition.coords, target) : null;
    const accuracy = s.lastPosition?.coords?.accuracy; const age = s.lastPosition ? Math.max(0, Math.round((Date.now() - s.lastPosition.timestamp) / 1000)) : null;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
    const todays = [...s.records.values()].filter(visit => visit.verified && new Date(visit.time).toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }) === today);
    const todayCount = todays.length;
    const todayTimes = todays.map(visit => new Date(visit.time).toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei', hour:'2-digit', minute:'2-digit', hour12:false })).join('、') || '尚無';
    const newStamps = todays.filter(visit => !visit.legacy).length;
    const officialProgress = s.temples.filter(temple => s.records.get(temple.id)?.verified).length;
    const options = s.temples.map(item => `<option value="${escape(item.id)}" ${target?.id === item.id ? 'selected' : ''}>${escape(item.name)}</option>`).join('');
    const nearby = measured.slice(0, 3).map(item => `<li>${escape(item.temple.name)}｜直線距離 ${formatDistance(item.distance)}</li>`).join('') || '<li>等待有效定位</li>';
    const map = target ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${target.latitude},${target.longitude}`)}&travelmode=walking` : '#';
    const currentTrend = !target || !s.lastPosition || !valid(s.lastPosition, s.rules)
      ? 'waiting' : trendEngine?.expire(Date.now(), s.rules).trend || 'waiting';
    const wake = window.mazuWakeLock?.status();
    const wakeControl = s.touring ? `<p class="assistant-wake"><strong>巡禮螢幕常亮</strong><br><small>保持畫面開啟，可能增加耗電。停止巡禮後自動解除。</small><br><button type="button" class="secondary-action" data-assistant-wake aria-pressed="${wake?.userEnabled ? 'true' : 'false'}">${wake?.userEnabled ? '關閉巡禮螢幕常亮' : '開啟巡禮螢幕常亮'}</button><br><small>${escape(wake?.message || '正在準備螢幕常亮功能。')}</small></p>` : '';
    root.innerHTML = `<article class="card assistant-card"><p id="assistantClock" class="assistant-clock">${escape(taiwanClock())}</p><h3>${s.touring ? '巡禮進行中' : '尚未開始巡禮'}</h3><p id="assistantElapsed">${s.touring ? `本次巡禮時間：${duration(s.elapsedMs)}` : '開始巡禮後才會啟用前景定位；鎖屏或切換 App 時提醒會暫停。'}</p><button type="button" class="assistant-primary" data-assistant-start>${s.touring ? '停止巡禮' : '開始巡禮'}</button>${wakeControl}<div id="formalReadiness"></div>${lastError ? `<p class="assistant-error">${escape(lastError)} <button type="button" data-assistant-retry>重新嘗試定位</button></p>` : ''}</article><article class="card assistant-card"><h3>目的地與距離</h3><p><strong>${target ? escape(target.name) : '尚未取得最近宮廟'}</strong>｜直線距離 ${formatDistance(distance)}</p><p class="assistant-trend">${trendPresentation(currentTrend)}</p><p class="muted">實心圓點代表宮廟，箭頭代表距離變化趨勢，並非道路導航方向。</p><p>GPS：${Number.isFinite(accuracy) ? `水平精度 ${Math.round(accuracy)}m` : '尚未取得'}｜${age === null ? '尚未更新' : `${age} 秒前更新`}</p><label>目的地模式 <select id="assistantDestination"><option value="auto">自動選擇最近宮廟</option><option value="locked">手動鎖定目的地</option></select></label><label>選擇宮廟 <select id="assistantTemple">${options}</select></label><div class="actions"><a ${target ? `href="${map}" target="_blank" rel="noopener noreferrer"` : ''}>🗺️ 步行導航</a></div></article><article class="card assistant-card"><h3>今日與累積成果</h3><p>今日有效正式打卡：${todayCount} 站｜今日新增印章：${newStamps} 枚</p><p>今日打卡時間：${escape(todayTimes)}</p><p>累積正式巡禮進度：${officialProgress}／${s.temples.length} 站</p><p class="muted">第36測試點不會納入上述正式成果。</p></article><article class="card assistant-card"><h3>最近三間宮廟</h3><ol>${nearby}</ol></article>`;
    const readinessHost = document.getElementById('formalReadiness');
    if (readinessHost && window.mazuReadiness) {
      readiness = window.mazuReadiness.create({ id:'formalReadinessCard', owner:'formal', getPosition:() => state()?.lastPosition, getRules:() => state()?.rules, isActive:() => Boolean(state()?.touring) });
      readinessHost.append(readiness.element);
    } else readiness = null;
    const destination = document.getElementById('assistantDestination'); destination.value = mode;
    document.getElementById('assistantTemple').disabled = mode !== 'locked';
  }
  function locationUpdated(event) {
    const position = event.detail?.position; if (!position) return;
    const s = state(); const target = mode === 'locked' ? s?.temples.find(item => item.id === targetId) : s?.temples.find(item => item.id === autoTargetId);
    trendEngine?.ingest(position, target, { rules: s?.rules }); lastError = ''; render();
  }
  window.addEventListener('mazu-location-update', locationUpdated);
  window.addEventListener('mazu-location-error', event => { resetTrend('waiting'); lastError = event.detail?.message || '定位失敗，請再試。'; render(); });
  window.addEventListener('mazu-location-invalid', () => { resetTrend(); render(); });
  window.addEventListener('mazu-tour-state', () => { if (!state()?.touring) resetTrend(); render(); });
  window.addEventListener('mazu-wake-lock-state', () => {
    readiness?.refresh();
    const button = document.querySelector('[data-assistant-wake]'); const wake = window.mazuWakeLock?.status();
    if (button && wake) { button.textContent = wake.userEnabled ? '關閉巡禮螢幕常亮' : '開啟巡禮螢幕常亮'; button.setAttribute('aria-pressed', String(Boolean(wake.userEnabled))); }
  });
  document.addEventListener('mazu-audio-status', () => readiness?.refresh());
  document.addEventListener('mazu-audio-settings', () => readiness?.refresh());
  window.addEventListener('mazu-panel-change', event => { if (event.detail?.id === 'assistant') render(); });
  document.addEventListener('click', async event => {
    if (event.target.closest('[data-assistant-start]')) {
      const started = await window.mazuPilgrimage?.startTour?.();
      if (started) window.mazuPilgrimage.selectPanel('assistant');
    }
    if (event.target.closest('[data-assistant-retry]')) {
      lastError = ''; const started = await window.mazuPilgrimage?.startTour?.(); if (started) render();
    }
    if (event.target.closest('[data-assistant-wake]')) {
      const wake = window.mazuWakeLock?.status();
      if (wake) window.mazuWakeLock.setEnabled(!wake.userEnabled, 'formal');
    }
  });
  document.addEventListener('change', event => {
    if (event.target.id === 'assistantDestination') {
      const wasAuto = mode === 'auto'; mode = event.target.value;
      if (mode === 'locked' && wasAuto) targetId = autoTargetId;
      if (mode === 'auto') targetId = '';
      resetTrend(); render();
    }
    if (event.target.id === 'assistantTemple') { targetId = event.target.value; mode = 'locked'; resetTrend(); render(); }
  });
  window.addEventListener('mazu-pilgrimage-ready', render);
  window.setInterval(() => {
    if (!document.getElementById('assistant')?.classList.contains('active')) return;
    const s = state();
    const clock = document.getElementById('assistantClock'); const elapsed = document.getElementById('assistantElapsed');
    if (clock) clock.textContent = taiwanClock();
    if (elapsed && s?.touring) elapsed.textContent = `本次巡禮時間：${duration(s.elapsedMs)}`;
  }, 1000);
  ensureUi();
  if (state()) render();
  window.dispatchEvent(new CustomEvent('mazu-assistant-ready'));
})();
