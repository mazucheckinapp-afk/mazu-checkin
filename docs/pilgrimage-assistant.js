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
  let personalView;
  let personalTransform = {x:0,y:0,scale:1};
  let renderedRevision;
  let photoReadVersion = 0;
  let photoEditorOpening = false;
  let savingAssistantPhoto = false;
  let refreshAfterSave = false;
  const defaultPhoto = './images/pilgrimage-journey.webp';
  const clampPhoto=(v,a,b)=>Math.max(a,Math.min(b,v));
  function applyCrop(image, transform, personal=true) {
    if(!image)return;
    image.style.setProperty('--assistant-x',`${transform.x}%`);image.style.setProperty('--assistant-y',`${transform.y}%`);image.style.setProperty('--assistant-scale',String(transform.scale));
    const frame=image.parentElement;
    if(personal&&image.naturalWidth&&image.naturalHeight&&frame.clientWidth&&frame.clientHeight){const x=frame.clientWidth/image.naturalWidth,y=frame.clientHeight/image.naturalHeight;image.style.setProperty('--assistant-cover',String(Math.max(x,y)/Math.min(x,y)))}else if(!personal)image.style.setProperty('--assistant-cover','1');
  }
  const photoEntry = home => ({...home?.departure, revision:home?.revision ?? null});

  function showPersonalPhoto(home, {force = false, previousRevision, operation} = {}) {
    const entry = photoEntry(home);
    if (!force && personalView?.ready && renderedRevision === entry.revision) return;
    const frame = document.querySelector('#assistantRoot .assistant-photo-frame');
    if (!frame) return;
    const notice = document.querySelector('#assistantRoot [data-assistant-photo-error]');
    personalView ||= window.mazuPhotoView.create(frame.querySelector('img'), {
      area:'assistant',
      measure:photo=>Object.fromEntries(['x','y','scale'].map(key=>[key,parseFloat(photo.style.getPropertyValue('--assistant-'+key))])),
      read: async () => photoEntry(await window.mazuJourneys.getHomeStory()),
      paint: (image, photo) => {
        personalTransform = photo?.assistantTransform || {x:0,y:0,scale:1};
        frame.classList.toggle('has-personal', Boolean(photo?.photo));
        frame.querySelector('[data-assistant-photo-adjust]').hidden = !photo?.photo;
        image.alt = photo?.photo ? '我的啟程照片' : '旅人背著綠色背包走訪宮廟';
        if (!photo?.photo && image.getAttribute('src') !== defaultPhoto) image.src = defaultPhoto;
        applyCrop(image, personalTransform, Boolean(photo?.photo));
        renderedRevision = photo?.revision;
        notice.hidden = true;
      },
      failed: () => { renderedRevision = undefined; notice.hidden = false; }
    });
    if (previousRevision && renderedRevision === previousRevision && personalView.reframe(entry,operation)) return;
    return personalView.show(entry,{operation});
  }

  async function refreshPersonalPhoto(force = false) {
    const version = ++photoReadVersion;
    try {
      const home = await window.mazuJourneys.getHomeStory();
      if (version === photoReadVersion) await showPersonalPhoto(home,{force:force === true});
    } catch {
      const notice = document.querySelector('[data-assistant-photo-error]');
      if (version === photoReadVersion && notice) notice.hidden = false;
    }
  }
  async function openPhotoEditor() {
    if (photoEditorOpening || document.querySelector('.assistant-photo-dialog[open]')) return;
    photoEditorOpening = true;
    let data;try{const home=await window.mazuJourneys.getHomeStory();if(!home?.departure?.photo)throw new Error('請先設定首頁啟程照片。');data={revision:home.revision,photo:home.departure.photo,transform:home.departure.assistantTransform||{x:0,y:0,scale:1}}}catch(error){window.alert(error.message||'目前無法調整照片。');return}finally{photoEditorOpening=false}
    const dialog=document.createElement('dialog');dialog.className='assistant-photo-dialog';dialog.innerHTML='<h2>調整巡禮助手照片</h2><p>此構圖獨立保存，不會改變首頁照片。</p><div class="assistant-photo-frame assistant-photo-preview has-personal"><img alt="照片構圖預覽"></div><div class="assistant-photo-actions"><button type="button" data-photo-zoom="-0.1">縮小</button><output>100%</output><button type="button" data-photo-zoom="0.1">放大</button></div><div class="assistant-photo-actions"><button type="button" data-photo-fill>填滿畫面</button><button type="button" data-photo-fit>適合相框</button><button type="button" data-photo-reset>恢復預設</button></div><div class="assistant-photo-actions"><button type="button" data-photo-retry hidden>重新載入照片</button><button type="button" data-photo-save>儲存</button><button type="button" data-photo-cancel>取消</button></div><p role="status"></p>';
    document.body.append(dialog);const frame=dialog.querySelector('.assistant-photo-preview'),output=dialog.querySelector('output'),status=dialog.querySelector('[role=status]'),transform={...data.transform},pointers=new Map();let start=null,pinch=null,busy=false;
    const render=()=>{applyCrop(frame.querySelector('img'),transform);output.value=`${Math.round(transform.scale*100)}%`};
    const saveButton = dialog.querySelector('[data-photo-save]');
    const retryButton = dialog.querySelector('[data-photo-retry]');
    const view = window.mazuPhotoView.create(frame.querySelector('img'), {
      area:'assistant-editor',
      read: async () => {
        const home = await window.mazuJourneys.getHomeStory();
        if (!dialog.open || home?.revision !== data.revision || !home?.departure?.photo) {
          throw new Error('照片資料已變更，請重新開啟編輯。');
        }
        return home.departure;
      },
      paint: () => {
        retryButton.hidden = true;
        saveButton.disabled = busy;
        status.textContent = '';
        render();
      },
      failed: error => {
        retryButton.hidden = false;
        saveButton.disabled = true;
        status.textContent = error instanceof Error ? error.message : '照片暫時無法讀取，原資料仍保留。';
      }
    });
    saveButton.disabled = true;
    view.show(data);
    window.addEventListener('resize',render);
    dialog.addEventListener('close',()=>{window.removeEventListener('resize',render);view.clear();dialog.remove()},{once:true});dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
    dialog.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || busy) return;
      if (button.hasAttribute('data-photo-cancel')) return dialog.close();
      if (button === retryButton) return view.show(null, {reload:true});
      if (button === saveButton) {
        busy = savingAssistantPhoto = true;
        saveButton.disabled = true;
        const operation=window.mazuPhotoView.begin('assistant',transform);
        try {
          const saved = await window.mazuJourneys.saveHomeStorySide('departure', {assistantTransform:{...transform}}, data.revision,{area:'assistant',operation});
          window.mazuPhotoView.record('assistant','save-verified',{operation,expected:saved.departure.assistantTransform});
          photoReadVersion++;
          await showPersonalPhoto(saved,{previousRevision:data.revision,operation});
          dialog.close();
          applyCrop(personalView?.image,personalTransform);
        } catch (error) {
          window.mazuPhotoView.record('assistant','save-rejected',{operation,error});
          status.textContent = error.message || '儲存失敗，原資料保留。';
          window.dispatchEvent(new Event('mazu-photo-protection-changed'));
          busy = false;
          saveButton.disabled = false;
        } finally {
          savingAssistantPhoto = false;
          if (refreshAfterSave) {
            refreshAfterSave = false;
            refreshPersonalPhoto();
          }
        }
        return;
      }
      if (button.hasAttribute('data-photo-fill') || button.hasAttribute('data-photo-reset')) {
        Object.assign(transform, {x:0,y:0,scale:1});
      }
      const image = view.image;
      if (button.hasAttribute('data-photo-fit') && image.naturalWidth && image.naturalHeight) {
        const x = frame.clientWidth / image.naturalWidth;
        const y = frame.clientHeight / image.naturalHeight;
        Object.assign(transform, {x:0,y:0,scale:clampPhoto(Math.min(x,y)/Math.max(x,y),.01,4)});
      }
      if (button.hasAttribute('data-photo-zoom')) {
        transform.scale = clampPhoto(transform.scale + Number(button.dataset.photoZoom),.01,4);
      }
      render();
    });
    frame.addEventListener('pointerdown',e=>{e.preventDefault();frame.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)start={x:e.clientX,y:e.clientY,value:{...transform},rect:frame.getBoundingClientRect()};if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),scale:transform.scale};start=null}});
    frame.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)||busy)return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2&&pinch?.distance){const [a,b]=[...pointers.values()];transform.scale=clampPhoto(pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/pinch.distance,.01,4)}else if(pointers.size===1&&start){transform.x=clampPhoto(start.value.x+(e.clientX-start.x)/start.rect.width*100,-80,80);transform.y=clampPhoto(start.value.y+(e.clientY-start.y)/start.rect.height*100,-80,80)}render()});
    const end=e=>{pointers.delete(e.pointerId);pinch=null;if(pointers.size===1){const q=[...pointers.values()][0];start={x:q.x,y:q.y,value:{...transform},rect:frame.getBoundingClientRect()}}else start=null};frame.addEventListener('pointerup',end);frame.addEventListener('pointercancel',end);dialog.showModal();render();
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
    const markup = `<article class="card assistant-card assistant-intro"><h3><img src="./images/flag.jpg" alt="" width="28" height="28"> 智慧朝聖之路</h3><p id="assistantClock" class="assistant-clock">${escape(taiwanClock())}</p><p>${s.touring ? '巡禮進行中' : '尚未開始巡禮'}｜<span id="assistantElapsed">本次巡禮時間：${duration(s.elapsedMs)}</span></p><button type="button" class="assistant-primary" data-assistant-start ${s.touring ? 'disabled' : ''}>開始巡禮</button><button type="button" class="assistant-stop" data-assistant-stop ${s.touring ? '' : 'disabled'}>結束巡禮</button><p id="assistantReadySummary">尚未開始巡禮，等待啟動</p>${lastError ? `<p class="assistant-error">${escape(lastError)}</p>` : ''}</article><article class="card assistant-card destination-dashboard"><h3>我的巡禮目的地</h3><div class="destination-name"><span aria-hidden="true">⛩️</span><strong class="assistant-target">${target ? escape(target.name) : '等待有效定位'}</strong></div><div class="distance-panel"><span>距離目的地</span><strong class="assistant-distance ${distanceParts ? '' : 'distance-waiting'}">${distanceParts ? `<span class="distance-value">${escape(distanceParts[1])}</span><span class="distance-unit">${distanceParts[2]}</span>` : escape(formattedDistance)}</strong><small>直線距離</small></div><div class="journey-trend-card trend-${currentTrend}"><div class="assistant-photo-frame"><img src="./images/pilgrimage-journey.webp" alt="旅人背著綠色背包走訪宮廟"><button type="button" data-assistant-photo-adjust hidden>調整照片</button></div><div class="journey-trend-content"><h4>智慧移動趨勢</h4><div class="assistant-trend">${trendPresentation(currentTrend)}</div><p>${trendDescriptions[currentTrend]}</p><p class="muted">趨勢圖示代表距離變化，非道路方向。</p></div></div><p data-assistant-photo-error role="status" hidden>照片暫時無法讀取，原資料仍保留。 <button type="button" data-assistant-photo-retry>重新載入照片</button></p><p class="destination-gps"><strong>${gpsDescription}</strong><br>GPS：${Number.isFinite(accuracy) ? `水平精度 ${Math.round(accuracy)}m` : '尚未取得'}｜${age === null ? '尚未更新' : `${age} 秒前更新`}</p><label>目的地模式 <select id="assistantDestination"><option value="auto">自動選擇最近宮廟</option><option value="locked">手動指定目的地</option></select></label><label>指定宮廟 <select id="assistantTemple">${options}</select></label><button type="button" class="secondary-action" data-assistant-select>指定目的地</button><div class="actions"><a ${target && Number.isFinite(distance) ? `href="${map}" target="_blank" rel="noopener noreferrer"` : 'aria-disabled="true"'}>🚶 步行導航</a><button type="button" data-checkin="${escape(target?.id || '')}" ${target && Number.isFinite(distance) && distance <= s.rules.checkinRadius && s.journey?.status === 'active' ? '' : 'disabled'}>📷 拍照打卡</button></div><p class="muted">${!target || !Number.isFinite(distance) ? '等待有效定位，無法打卡。' : s.journey?.status !== 'active' ? '目前旅程為唯讀，無法打卡。' : distance > s.rules.checkinRadius ? '距離須在 50 公尺內才能打卡。' : '可進入拍照打卡，儲存時將再次驗證定位。'}</p></article><article class="card assistant-card"><h3>最近三間宮廟</h3><ol>${nearby}</ol></article><article class="card assistant-card"><h3>智慧巡禮就緒狀態</h3><div id="formalReadiness"></div>${wakeControl}</article><article class="card assistant-card"><h3>今日巡禮成果</h3><div class="assistant-results"><div><b>${todayCount}</b>今日有效打卡站</div><div><b>${newStamps}</b>今日新增印章</div><div><b id="assistantElapsedResult">${duration(s.elapsedMs)}</b>本次巡禮時間</div><div><b>${officialProgress}／${s.temples.length}</b>累積正式進度</div></div><p>今日打卡時間：${escape(todayTimes)}</p></article>`;
    const template = document.createElement('template');
    template.innerHTML = markup;
    const dashboard = root.querySelector('.destination-dashboard');
    if (!dashboard) {
      root.replaceChildren(template.content);
      const frame = root.querySelector('.assistant-photo-frame');
      if (typeof ResizeObserver === 'function') {
        new ResizeObserver(() => {
          if (personalView) applyCrop(personalView.image,personalTransform,frame.classList.contains('has-personal'));
        }).observe(frame);
      }
    } else {
      // Update siblings in place so GPS redraws never detach the live photo,
      // including while WebKit is resuming or paints a newly saved crop.
      const nextDashboard = template.content.querySelector('.destination-dashboard');
      const trend = dashboard.querySelector('.journey-trend-card');
      const nextTrend = nextDashboard.querySelector('.journey-trend-card');
      const notice = dashboard.querySelector('[data-assistant-photo-error]');
      const nextNotice = nextDashboard.querySelector('[data-assistant-photo-error]');
      trend.className = nextTrend.className;
      trend.querySelector('.journey-trend-content').replaceWith(nextTrend.querySelector('.journey-trend-content'));
      while (dashboard.firstChild !== trend) dashboard.firstChild.remove();
      while (nextDashboard.firstChild !== nextTrend) trend.before(nextDashboard.firstChild);
      while (dashboard.lastChild !== notice) dashboard.lastChild.remove();
      while (nextNotice.nextSibling) dashboard.append(nextNotice.nextSibling);
      while (root.firstChild !== dashboard) root.firstChild.remove();
      while (root.lastChild !== dashboard) root.lastChild.remove();
      while (template.content.firstChild !== nextDashboard) dashboard.before(template.content.firstChild);
      nextDashboard.remove();
      root.append(template.content);
    }
    if (personalView) applyCrop(personalView.image,personalTransform,personalView.image.parentElement.classList.contains('has-personal'));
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
  window.addEventListener('mazu-home-story-changed', () => {
    if (savingAssistantPhoto) refreshAfterSave = true;
    else refreshPersonalPhoto();
  });
  window.addEventListener('mazu-photo-reload', () => refreshPersonalPhoto(true));
  window.addEventListener('pageshow', event => { if (event.persisted) refreshPersonalPhoto(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && personalView && !personalView.ready) refreshPersonalPhoto(true);
  });
  window.addEventListener('resize', () => {
    if (personalView) applyCrop(personalView.image, personalTransform, personalView.image.parentElement.classList.contains('has-personal'));
  });
  window.addEventListener('pagehide', () => { photoReadVersion++; renderedRevision=undefined; personalView?.clear(); });
  document.addEventListener('click', async event => {
    if (event.target.closest('[data-assistant-photo-retry]')) { refreshPersonalPhoto(true); return; }
    if (event.target.closest('[data-assistant-photo-adjust]')) { await openPhotoEditor(); return; }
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
