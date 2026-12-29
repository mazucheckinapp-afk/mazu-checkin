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
  let startPending = false;
  let displayedPositionValid = false;
  let personalPhotoUrl = null;
  let photoReadVersion = 0;
  const defaultPhoto = './images/pilgrimage-journey.webp';
  function applyPersonalPhoto() {
    const image = document.querySelector('#assistantRoot .journey-trend-card > img');
    if (!image) return;
    image.src = personalPhotoUrl || defaultPhoto;
    image.alt = personalPhotoUrl ? '我的啟程照片' : '旅人背著綠色背包走訪宮廟';
  }
  async function refreshPersonalPhoto() {
    const version = ++photoReadVersion;
    try {
      await window.mazuJourneys.open();
      const entry = await window.mazuJourneys.getPilgrimageStory(window.mazuJourneys.taiwanYear());
      if (version !== photoReadVersion) return;
      const next = entry?.departure?.photo ? URL.createObjectURL(entry.departure.photo) : null;
      const previous = personalPhotoUrl;
      personalPhotoUrl = next;
      applyPersonalPhoto();
      if (previous) URL.revokeObjectURL(previous);
    } catch { /* Keep the last successfully displayed photo on storage errors. */ }
  }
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
    return `<span class="trend-icon" role="img" aria-label="${data.label}"><svg viewBox="${value === 'waiting' ? '0 2 24 20' : '0 5 24 14'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${data.svg}</svg></span><strong>${data.label}</strong>`;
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
    displayedPositionValid = Boolean(s.lastPosition && valid(s.lastPosition, s.rules));
    const measured = lastError ? [] : measurements(s); const auto = measured[0];
    if (mode === 'auto' && auto) {
      const current = measured.find(item => item.temple.id === autoTargetId);
      if (!current || auto.distance + 15 < current.distance) { if (autoTargetId !== auto.temple.id) resetTrend(); autoTargetId = auto.temple.id; }
    }
    const target = mode === 'locked' ? s.temples.find(item => item.id === targetId) : s.temples.find(item => item.id === autoTargetId);
    const distance = !lastError && target && s.lastPosition && valid(s.lastPosition, s.rules) ? window.mazuPilgrimage.distanceMetres(s.lastPosition.coords, target) : null;
    const accuracy = s.lastPosition?.coords?.accuracy; const age = s.lastPosition ? Math.max(0, Math.round((Date.now() - s.lastPosition.timestamp) / 1000)) : null;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
    const todays = [...s.records.values()].filter(visit => visit.verified && new Date(visit.time).toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' }) === today);
    const todayCount = todays.length;
    const todayTimes = todays.map(visit => new Date(visit.time).toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei', hour:'2-digit', minute:'2-digit', hour12:false })).join('、') || '尚無';
    const newStamps = todays.filter(visit => !visit.legacy).length;
    const officialProgress = s.temples.filter(temple => s.records.get(temple.id)?.verified).length;
    const options = s.temples.map(item => `<option value="${escape(item.id)}" ${target?.id === item.id ? 'selected' : ''}>${escape(item.name)}</option>`).join('');
    const nearby = measured.slice(0, 3).map(item => `<li><strong>${escape(item.temple.name)}</strong>｜直線距離 <b>${formatDistance(item.distance)}</b></li>`).join('') || '<li>等待有效定位</li>';
    const map = target ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${target.latitude},${target.longitude}`)}&travelmode=walking` : '#';
    const currentTrend = lastError || !target || !s.lastPosition || !valid(s.lastPosition, s.rules)
      ? 'waiting' : trendEngine?.expire(Date.now(), s.rules).trend || 'waiting';
    const formattedDistance = formatDistance(distance);
    const distanceParts = /^(.*?) (公尺|公里)$/.exec(formattedDistance);
    const trendDescriptions = { approaching:'與目的地的直線距離正在縮短。', leaving:'與目的地的直線距離正在增加。', steady:'目前距離變化不明顯。', analysing:'正在依定位資料分析距離變化。', waiting:'取得有效定位後顯示移動趨勢。' };
    const gpsDescription = lastError ? `定位失敗：${escape(lastError)}` : !s.lastPosition ? '等待有效定位' : !valid(s.lastPosition, s.rules) ? (age !== null && age > s.rules.maxLocationAgeMs / 1000 ? '定位資料已過期' : '定位資料無效或精度不足') : '定位有效';
    const wake = window.mazuWakeLock?.status();
    const wakeControl = s.touring ? `<p class="assistant-wake"><strong>巡禮螢幕常亮</strong><br><small>保持畫面開啟，可能增加耗電。停止巡禮後自動解除。</small><br><button type="button" class="secondary-action" data-assistant-wake aria-pressed="${wake?.userEnabled ? 'true' : 'false'}">${wake?.userEnabled ? '關閉巡禮螢幕常亮' : '開啟巡禮螢幕常亮'}</button><br><small>${escape(wake?.message || '正在準備螢幕常亮功能。')}</small></p>` : '';
    root.innerHTML = `<article class="card assistant-card assistant-intro"><h3><img src="./images/flag.jpg" alt="" width="28" height="28"> 智慧朝聖之路</h3><p id="assistantClock" class="assistant-clock">${escape(taiwanClock())}</p><p>${s.touring ? '巡禮進行中' : '尚未開始巡禮'}｜<span id="assistantElapsed">本次巡禮時間：${duration(s.elapsedMs)}</span></p><button type="button" class="assistant-primary" data-assistant-start ${s.touring ? 'disabled' : ''}>開始巡禮</button><button type="button" class="assistant-stop" data-assistant-stop ${s.touring ? '' : 'disabled'}>結束巡禮</button><p id="assistantReadySummary">尚未開始巡禮，等待啟動</p>${lastError ? `<p class="assistant-error">${escape(lastError)}</p>` : ''}</article><article class="card assistant-card destination-dashboard"><h3>我的巡禮目的地</h3><div class="destination-name"><span aria-hidden="true">⛩️</span><strong class="assistant-target">${target ? escape(target.name) : '等待有效定位'}</strong></div><div class="distance-panel"><span>距離目的地</span><strong class="assistant-distance ${distanceParts ? '' : 'distance-waiting'}">${distanceParts ? `<span class="distance-value">${escape(distanceParts[1])}</span><span class="distance-unit">${distanceParts[2]}</span>` : escape(formattedDistance)}</strong><small>直線距離</small></div><div class="journey-trend-card trend-${currentTrend}"><img src="./images/pilgrimage-journey.webp" alt="旅人背著綠色背包走訪宮廟"><div class="journey-trend-content"><h4>智慧移動趨勢</h4><div class="assistant-trend">${trendPresentation(currentTrend)}</div><p>${trendDescriptions[currentTrend]}</p><p class="muted">趨勢圖示代表距離變化，非道路方向。</p></div></div><p class="destination-gps"><strong>${gpsDescription}</strong><br>GPS：${Number.isFinite(accuracy) ? `水平精度 ${Math.round(accuracy)}m` : '尚未取得'}｜${age === null ? '尚未更新' : `${age} 秒前更新`}</p><label>目的地模式 <select id="assistantDestination"><option value="auto">自動選擇最近宮廟</option><option value="locked">手動指定目的地</option></select></label><label>指定宮廟 <select id="assistantTemple">${options}</select></label><button type="button" class="secondary-action" data-assistant-select>指定目的地</button><div class="actions"><a ${target && Number.isFinite(distance) ? `href="${map}" target="_blank" rel="noopener noreferrer"` : 'aria-disabled="true"'}>🚶 步行導航</a><button type="button" data-checkin="${escape(target?.id || '')}" ${target && Number.isFinite(distance) && distance <= s.rules.checkinRadius && s.journey?.status === 'active' ? '' : 'disabled'}>📷 拍照打卡</button></div><p class="muted">${!target || !Number.isFinite(distance) ? '等待有效定位，無法打卡。' : s.journey?.status !== 'active' ? '目前旅程為唯讀，無法打卡。' : distance > s.rules.checkinRadius ? '距離須在 50 公尺內才能打卡。' : '可進入拍照打卡，儲存時將再次驗證定位。'}</p></article><article class="card assistant-card"><h3>最近三間宮廟</h3><ol>${nearby}</ol></article><article class="card assistant-card"><h3>智慧巡禮就緒狀態</h3><div id="formalReadiness"></div>${wakeControl}</article><article class="card assistant-card"><h3>今日巡禮成果</h3><div class="assistant-results"><div><b>${todayCount}</b>今日有效打卡站</div><div><b>${newStamps}</b>今日新增印章</div><div><b id="assistantElapsedResult">${duration(s.elapsedMs)}</b>本次巡禮時間</div><div><b>${officialProgress}／${s.temples.length}</b>累積正式進度</div></div><p>今日打卡時間：${escape(todayTimes)}</p></article>`;
    applyPersonalPhoto();
    const readinessHost = document.getElementById('formalReadiness');
    if (readinessHost && window.mazuReadiness) {
      readiness = window.mazuReadiness.create({ id:'formalReadinessCard', owner:'formal', getPosition:() => lastError ? null : state()?.lastPosition, getRules:() => state()?.rules, isActive:() => Boolean(state()?.touring) });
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
  window.addEventListener('mazu-panel-change', event => { if (event.detail?.id === 'assistant') { render(); refreshPersonalPhoto(); } });
  window.addEventListener('mazu-pilgrimage-story-changed', refreshPersonalPhoto);
  window.addEventListener('pageshow', event => { if (event.persisted) refreshPersonalPhoto(); });
  window.addEventListener('pagehide', () => { photoReadVersion++; if (personalPhotoUrl) URL.revokeObjectURL(personalPhotoUrl); personalPhotoUrl = null; });
  document.addEventListener('click', async event => {
    if (event.target.closest('[data-assistant-start]')) {
      if (startPending || state()?.touring) return;
      startPending = true;
      event.target.closest('[data-assistant-start]').disabled = true;
      try { const started = await window.mazuPilgrimage?.startTour?.(); if (started) window.mazuPilgrimage.selectPanel('assistant'); else lastError = document.getElementById('locationStatus')?.textContent || '目前無法開始巡禮。'; }
      finally { startPending = false; render(); }
    }
    if (event.target.closest('[data-assistant-stop]') && state()?.touring) window.mazuPilgrimage?.endTour?.();
    if (event.target.closest('[data-assistant-select]')) { mode = 'locked'; targetId = document.getElementById('assistantTemple')?.value || autoTargetId; resetTrend(); render(); }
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
    if (Boolean(s?.lastPosition && valid(s.lastPosition, s.rules)) !== displayedPositionValid) { render(); return; }
    const clock = document.getElementById('assistantClock'); const elapsed = document.getElementById('assistantElapsed');
    if (clock) clock.textContent = taiwanClock();
    if (elapsed && s?.touring) elapsed.textContent = `本次巡禮時間：${duration(s.elapsedMs)}`;
    const resultElapsed = document.getElementById('assistantElapsedResult');
    if (resultElapsed && s) resultElapsed.textContent = duration(s.elapsedMs);
    readiness?.refresh();
  }, 1000);
  ensureUi();
  if (state()) render();
  window.dispatchEvent(new CustomEvent('mazu-assistant-ready'));
})();
