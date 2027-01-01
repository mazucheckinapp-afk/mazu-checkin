const $ = id => document.getElementById(id);
// Preserve diagnostic routines for isolated development testing, but keep the public PWA interface free of diagnostic controls.
document.getElementById('debugToggle')?.remove();
document.getElementById('debugPanel')?.remove();
const researchSurvey = window.mazuResearchSurvey;
const memorialNavButton = document.querySelector('.bottom [data-panel="stamps"]');
if (memorialNavButton) {
  const icon = document.createElement('img');
  icon.className = 'nav-memorial-icon';
  icon.src = './assets/nav-memorial-stamp.svg';
  icon.width = 24;
  icon.height = 24;
  icon.alt = '';
  icon.setAttribute('aria-hidden', 'true');
  memorialNavButton.replaceChildren(icon, document.createTextNode('我的紀念章'));
}
const surveyButton = document.querySelector('[data-info="feedback"]');
document.getElementById('copyContactEmail')?.addEventListener('click', async () => {
  const email = 'mazu.checkin.app@gmail.com', status = document.getElementById('contactCopyStatus');
  let copied = false;
  try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(email); copied = true; } } catch (_) {}
  if (!copied) {
    const input = document.createElement('textarea'); input.value = email; input.setAttribute('readonly', ''); input.style.cssText = 'position:fixed;left:-9999px'; document.body.append(input);
    try { input.select(); copied = document.execCommand('copy') === true; } catch (_) {} finally { input.remove(); }
  }
  status.textContent = copied ? '聯絡信箱已複製' : '無法自動複製，請手動選取上方信箱。';
});
if (surveyButton && researchSurvey?.enabled) {
  surveyButton.dataset.info = 'survey';
  surveyButton.querySelector('span:last-child').textContent = '朝聖問卷';
} else if (surveyButton) {
  surveyButton.hidden = true;
  surveyButton.disabled = true;
}
const usageNotice = document.querySelector('.notice');
if (usageNotice) usageNotice.textContent = '開啟「開始巡禮」並保留此頁在前景，即可收到已開放站點的 300 公尺接近提醒；進入 50 公尺內才可拍照打卡。鎖屏或切換到其他 App 時，定位提醒會暫停。';
function completeMobileInstallGuide() {
  const guide = document.getElementById('mobileUseCard');
  if (!guide) return;
  const headings = [...guide.querySelectorAll(':scope > h3')];
  const iphone = headings.find(node => node.textContent === 'iPhone 安裝方式');
  const photo = headings.find(node => node.textContent === '拍照打卡');
  const legacyAndroid = headings.find(node => node.textContent === 'Android 安裝方式');
  if (!iphone || !photo) return;
  const iphoneText = iphone.nextElementSibling;
  legacyAndroid?.nextElementSibling?.remove();
  legacyAndroid?.remove();
  const androidHeading = document.createElement('h3'); androidHeading.textContent = 'Android 安裝方式';
  const androidCopy = [
    '建議使用 Google Chrome 開啟本站，點選網站內的安裝按鈕，並依照系統提示完成安裝。',
    '也可透過 Chrome 右上角「⋮」選單，選擇「安裝應用程式」或「加到主畫面」，依畫面提示完成安裝。',
    '若使用 LINE 內建瀏覽器或其他不支援完整安裝的瀏覽器，請依本站安裝指引使用 Chrome 開啟。'
  ].map(text => { const paragraph = document.createElement('p'); paragraph.textContent = text; return paragraph; });
  guide.insertBefore(iphone, photo);
  if (iphoneText) guide.insertBefore(iphoneText, photo);
  guide.insertBefore(androidHeading, photo);
  androidCopy.forEach(paragraph => guide.insertBefore(paragraph, photo));
}
document.addEventListener('DOMContentLoaded', () => window.setTimeout(completeMobileInstallGuide, 0), { once: true });
const gpsRules = window.mazuGpsStateMachine?.defaults || { reminderRadius: 300, reminderRearmRadius: 350, reminderRearmDelayMs: 60000, checkinRadius: 50, maxAccuracy: 30, maxLocationAgeMs: 30000 };
const radius = gpsRules.checkinRadius;
const maxAccuracy = gpsRules.maxAccuracy;
const maxLocationAgeMs = gpsRules.maxLocationAgeMs;
const locationOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };
const photoSlots = [1, 2];
const records = new Map();
const nearby = new Map();
const previewUrls = [];
const hiddenExploreNoteTempleIds = new Set(['temple_14', 'temple_16', 'temple_28']);
const recordUrls = [];
const expandedReflections = new Set();
let temples = [];
let city = '全部';
let selected;
let checkinJourneyId;
let removedPhotoSlots = new Set();
const photoSelectionVersion = new Map(photoSlots.map(slot => [slot, 0]));
let watchId = null;
let touring = false;
let database;
let currentJourney;
let lastPosition;
let restartTimer = null;
let audioContext;
let audioEnabled = false;
let wakeLockSentinel = null;
let wakeLockRequested = false;
let gpsState;
let tourStartedAt = null;
let stoppedTourElapsedMs = 0;
let tourStatusFix = null, tourStatusError = false, tourStatusExpiry = null, tourPageHidden = false;
const debugEvents = [];

function updateTourStatus() {
  const tag = document.querySelector('.tag');
  if (!tag) return;
  if (tourStatusExpiry) { clearTimeout(tourStatusExpiry); tourStatusExpiry = null; }
  if (!touring) {
    delete tag.dataset.tourStatus; tag.textContent = '手機巡禮版';
    tag.removeAttribute('role'); tag.removeAttribute('tabindex'); tag.removeAttribute('aria-label');
    return;
  }
  const coordinator = window.mazuGpsCoordinator?.status();
  const foreground = !document.hidden && !tourPageHidden;
  const fixValid = foreground && coordinator?.owner === 'formal' && coordinator?.watching &&
    tourStatusFix && window.mazuGpsStateMachine?.validPosition(tourStatusFix, Date.now(), gpsRules);
  const status = foreground && tourStatusError ? 'error' : fixValid ? 'active' : 'waiting';
  const labels = { active:'巡禮 GPS 啟動中', waiting:'巡禮 GPS 等待中', error:'巡禮 GPS 異常' };
  tag.dataset.tourStatus = status; tag.textContent = labels[status];
  tag.setAttribute('role', 'button'); tag.setAttribute('tabindex', '0'); tag.setAttribute('aria-label', `${labels[status]}，返回巡禮助手`);
  if (fixValid) tourStatusExpiry = setTimeout(updateTourStatus, Math.max(1, tourStatusFix.timestamp + gpsRules.maxLocationAgeMs - Date.now() + 1));
}
const tourStatusTag = document.querySelector('.tag');
tourStatusTag?.addEventListener('click', () => { if (touring) selectPanel('assistant'); });
tourStatusTag?.addEventListener('keydown', event => { if (touring && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); selectPanel('assistant'); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) tourStatusFix = null; updateTourStatus(); });
window.addEventListener('pagehide', () => { tourPageHidden = true; tourStatusFix = null; updateTourStatus(); });
window.addEventListener('pageshow', () => { tourPageHidden = false; updateTourStatus(); });

function isIos() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function isStandalone() { return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true; }
function addDebugEvent(type, detail) {
  debugEvents.unshift({ time: new Date().toISOString(), type, detail });
  debugEvents.splice(100);
  try { localStorage.setItem('mazu_ios_field_debug_v1', JSON.stringify(debugEvents)); } catch {}
  renderDebug();
}
function loadDebugEvents() {
  try { const saved = JSON.parse(localStorage.getItem('mazu_ios_field_debug_v1') || '[]'); if (Array.isArray(saved)) debugEvents.push(...saved.slice(0, 100)); } catch {}
}
function formatTime(value) { return value ? new Date(value).toLocaleString('zh-TW', { hour12: false }) : '尚未取得'; }
function nearestTemple(coords) { return temples.filter(hasCoordinates).map(temple => ({ temple, distance: distanceMetres(coords, temple) })).sort((a, b) => a.distance - b.distance)[0]; }
function renderDebug() {
  const status = $('debugStatus');
  if (!status) return;
  const nearest = lastPosition ? nearestTemple(lastPosition.coords) : null;
  const permission = navigator.permissions?.query ? '可查詢（實際狀態於定位請求後確認）' : 'Safari 未提供 Permissions API 查詢';
  const rows = [
    ['裝置／瀏覽器', `${isIos() ? 'iOS / iPhone 或 iPad' : '非 iOS'}｜${navigator.userAgent}`],
    ['Safari／PWA 模式', isStandalone() ? '加入主畫面（standalone）' : '瀏覽器分頁模式'],
    ['GPS 狀態', touring ? (document.hidden ? '巡禮已暫停（頁面背景）' : '巡禮監看中') : '未啟動'],
    ['定位權限', permission],
    ['定位精度', lastPosition ? `${Math.round(lastPosition.coords.accuracy)} m` : '尚未取得'],
    ['最近宮廟', nearest ? nearest.temple.name : '尚未取得'],
    ['宮廟距離', nearest ? `${Math.round(nearest.distance)} m` : '尚未取得'],
    ['最後定位更新', formatTime(lastPosition?.timestamp)],
    ['音效', audioEnabled ? '已由使用者啟用（僅前景提醒）' : '未啟用'],
    ['Wake Lock', wakeLockSentinel ? '保持螢幕開啟中' : (wakeLockRequested ? '要求中／暫不可用' : '未啟用')],
    ['頁面狀態', document.hidden ? '背景／鎖屏' : '前景']
  ];
  status.replaceChildren(...rows.flatMap(([label, value]) => { const dt = document.createElement('dt'); dt.textContent = label; const dd = document.createElement('dd'); dd.textContent = value; return [dt, dd]; }));
  $('debugEvents').replaceChildren(...debugEvents.slice(0, 20).map(entry => { const item = document.createElement('li'); item.textContent = `${formatTime(entry.time)}｜${entry.type}｜${entry.detail}`; return item; }));
  $('enableAudio').textContent = audioEnabled ? '提醒音效已啟用' : '啟用提醒音效';
  $('wakeLock').textContent = wakeLockSentinel ? '關閉保持螢幕開啟' : '保持螢幕開啟';
}
async function enableAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) throw new Error('此瀏覽器不支援 Web Audio。');
  audioContext ||= new Context();
  await audioContext.resume();
  audioEnabled = audioContext.state === 'running';
  addDebugEvent('音效', audioEnabled ? '使用者已啟用前景提醒音效' : '音效未能啟用');
  return audioEnabled;
}
function playArrivalSound() {
  if (window.mazuAudio) { window.mazuAudio.playArrival().catch(() => {}); return; }
  if (!audioEnabled || !audioContext || document.hidden) return;
  const oscillator = audioContext.createOscillator(); const gain = audioContext.createGain();
  oscillator.frequency.setValueAtTime(880, audioContext.currentTime); gain.gain.setValueAtTime(0.0001, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(0.16, audioContext.currentTime + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.45);
  oscillator.connect(gain).connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + 0.46);
}
async function setWakeLock(enabled) {
  if (!window.mazuWakeLock || !touring) return false;
  return window.mazuWakeLock.setEnabled(enabled, 'formal');
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function openDatabase() {
  return window.mazuJourneys.open();
}

function useStore(mode, operation) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('visits', mode);
    const request = operation(transaction.objectStore('visits'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function initialize() {
  const response = await fetch('./temple_data.json');
  if (!response.ok) throw new Error('宮廟資料讀取失敗。');
  temples = await response.json();
  gpsState = window.mazuGpsStateMachine?.create?.() || null;
  try {
    database = await openDatabase();
    currentJourney = await window.mazuJourneys.initialize(temples);
    temples = currentJourney.templeSnapshot;
    for (const visit of await window.mazuJourneys.visits(currentJourney.id)) records.set(visit.id, visit);
  } catch {
    database = null;
    $('appStatus').textContent = '無法開啟本機資料庫。請允許網站儲存資料後重新載入。';
  }
  render();
  window.mazuPilgrimage = {
    startTour,
    endTour,
    selectPanel,
    openPilgrimageSurvey,
    distanceMetres,
    preparePhoto: resizePhoto,
    getState: () => ({
      touring,
      lastPosition,
      temples: [...temples],
      records: new Map(records),
      journey: currentJourney,
      startedAt: tourStartedAt,
      elapsedMs: touring && tourStartedAt ? Date.now() - tourStartedAt : stoppedTourElapsedMs,
      rules: gpsRules
    })
  };
  window.dispatchEvent(new CustomEvent('mazu-pilgrimage-ready'));
}

const hasCoordinates = temple => Number.isFinite(temple.latitude) && Number.isFinite(temple.longitude);
const templeById = id => temples.find(temple => temple.id === id);
const dateText = time => new Date(time).toLocaleString('zh-TW', { hour12: false });

function clearUrls(urls) {
  for (const url of urls.splice(0)) URL.revokeObjectURL(url);
}

function photoUrl(blob, urls) {
  const url = URL.createObjectURL(blob);
  urls.push(url);
  return url;
}

function card(temple, recordOnly = false) {
  const visit = records.get(temple.id);
  const query = hasCoordinates(temple)
    ? [temple.latitude, temple.longitude].join(',')
    : temple.address || [temple.city, temple.district, temple.name].join(' ');
  const mark = visit?.verified ? '已取得印章' : visit?.legacy ? '舊版展示打卡' :
    visit ? '已儲存參拜紀錄' : hasCoordinates(temple) ? 'GPS 打卡' : 'GPS 座標待確認';
  const distance = hasCoordinates(temple) && window.mazuGpsStateMachine?.validPosition(lastPosition, Date.now(), gpsRules)
    ? distanceMetres(lastPosition.coords, temple) : null;
  const distanceInfo = hasCoordinates(temple) ? `<div class="muted" data-temple-distance="${escapeHtml(temple.id)}">直線距離：${window.mazuGpsStateMachine?.formatDistance(distance) || '等待有效定位'}</div>` : '';
  const detail = recordOnly ? `
    <p class="muted">打卡時間：${escapeHtml(visit.legacy ? visit.time : dateText(visit.time))}</p>
    <div class="record-photos">${(visit.photos || []).map((blob, i) =>
      `<img loading="lazy" src="${photoUrl(blob, recordUrls)}" alt="打卡照片 ${i + 1}">`).join('')}</div>
    ${visit.reflection ? reflectionPreview(temple.id, visit.reflection) : '<p class="muted">尚未填寫巡禮心得。</p>'}
    ${window.mazuCultureGuide?.render(temple.id) || '<section class="culture-guide"><p class="culture-loading">宮廟文化資料載入中…</p></section>'}` : '';
  const action = recordOnly ? `<button data-remove="${escapeHtml(temple.id)}">取消紀錄</button><button type="button" class="secondary-action" data-share="${escapeHtml(temple.id)}">分享我的巡禮足跡</button>`
    : `<button data-checkin="${escapeHtml(temple.id)}">${hasCoordinates(temple) ? '拍照打卡' : '記錄參拜'}</button>`;
  return `<article class="card" ${recordOnly ? `id="record-${escapeHtml(temple.id)}" tabindex="-1"` : ''}>
    <div class="card-top"><div class="temple-icon">⛩️</div><div>
      <h3>${escapeHtml(temple.name)}</h3><div class="muted">📍 ${escapeHtml(temple.city)}・${escapeHtml(temple.district)}</div>
    </div></div>
    ${temple.address ? `<div class="muted">${escapeHtml(temple.address)}</div>` : ''}
    ${distanceInfo}
    ${temple.notes && !hiddenExploreNoteTempleIds.has(temple.id) ? `<span class="chip">${escapeHtml(temple.notes)}</span>` : ''}
    <div><span class="chip ${visit ? 'done' : ''}">${mark}</span></div>${detail}
    <div class="actions"><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}" target="_blank" rel="noopener noreferrer">🗺️ 地圖導航</a>${action}</div>
  </article>`;
}

function render() {
  const visits = temples.filter(temple => records.has(temple.id));
  const stamps = visits.filter(temple => records.get(temple.id).verified);
  const progress = temples.length ? Math.round(visits.length / temples.length * 100) : 0;
  $('totalCount').textContent = temples.length;
  $('doneCount').textContent = visits.length;
  $('percent').textContent = progress + '%';
  $('progressFill').style.width = progress + '%';
  $('stampCount').textContent = `已收集 ${stamps.length} 枚`;
  const query = $('search').value.trim().toLowerCase();
  const cities = ['全部', ...new Set(temples.map(temple => temple.city))];
  $('filters').innerHTML = cities.map(name =>
    `<button data-city="${escapeHtml(name)}" class="${name === city ? 'active' : ''}">${escapeHtml(name)}</button>`).join('');
  const shown = temples.filter(temple =>
    (city === '全部' || temple.city === city) &&
    [temple.name, temple.city, temple.district].join(' ').toLowerCase().includes(query));
  $('results').textContent = `共 ${shown.length} 站`;
  $('cards').innerHTML = shown.map(temple => card(temple)).join('') || '<div class="empty">找不到符合的宮廟。</div>';
  clearUrls(recordUrls);
  $('recordCards').innerHTML = visits.map(temple => card(temple, true)).join('') ||
    '<div class="empty">還沒有打卡紀錄。</div>';
  $('stampCards').innerHTML = temples.map(temple => {
    const entry = records.get(temple.id);
    const name = escapeHtml(temple.name);
    return entry?.verified
      ? `<button class="stamp" data-stamp="${escapeHtml(temple.id)}"><span class="stamp-mark" aria-hidden="true">🏮</span><strong>${name}</strong><small>已收集</small></button>`
      : `<div class="stamp locked"><strong>${name}</strong><small>${hasCoordinates(temple) ? '尚未取得' : 'GPS 尚未開放'}</small></div>`;
  }).join('');
  document.dispatchEvent(new CustomEvent('mazu-render', { detail: { temples, records, journey: currentJourney } }));
}

async function loadJourney(journey) {
  currentJourney = journey;
  temples = journey.templeSnapshot;
  records.clear();
  for (const visit of await window.mazuJourneys.visits(journey.id)) records.set(visit.id, visit);
  render();
  selectPanel('stamps');
}

function selectPanel(id) {
  document.querySelectorAll('[data-panel]').forEach(button => {
    const active = button.dataset.panel === id;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  document.querySelectorAll('.panel').forEach(panel => panel.classList.toggle('active', panel.id === id));
  window.scrollTo(0, 0);
  window.dispatchEvent(new CustomEvent('mazu-panel-change', { detail: { id } }));
}

const informationEntries = {
  guide: {
    title: '使用說明',
    body: `<h3>開始巡禮</h3><p>可從「宮廟探索」搜尋站點、查看地圖導航；需要時請點選「取得定位」查看目前位置。開始巡禮後，僅在頁面保持前景時，進入宮廟 300 公尺內會顯示提醒。</p><h3>拍照打卡</h3><p>當您距離宮廟 50 公尺以內，且 GPS 定位精度符合要求時，即可進行拍照打卡。您可以現場拍攝或從相簿選取一至兩張照片，並自由填寫最多 1,000 字的巡禮心得，確認後即可完成打卡並獲得專屬電子紀念章。</p><p>為確保打卡位置的準確性，系統將使用 30 秒內的有效定位資料，且 GPS 水平定位精度須在 30 公尺以內。</p><h3>資料保存</h3><p>打卡紀錄、照片與印章僅保存在目前裝置的瀏覽器中；清除網站資料或更換裝置後可能無法保留。</p>`
  },
  terms: {
    title: '使用條款',
    body: `<h3>服務性質</h3><p>本系統為非官方的巡禮輔助工具，提供宮廟探索、個人打卡與本機紀錄功能，不代表主辦單位、宮廟或任何政府機關。</p><h3>資訊使用</h3><p>遶境路線、站點與活動資訊可能隨年度調整，請以主辦單位與各宮廟的正式公告為準。</p><h3>使用責任</h3><p>請依現場指示與交通規則使用本系統；本機打卡與數位印章不構成活動資格、官方證明或任何獎勵依據。</p><h3>智慧財產權</h3><p>請尊重原創作品及第三方授權，未經相關權利人授權不得重製受保護作品或冒用本專題名義；法律允許的利用不受影響。歡迎分享自己的照片、紀念章與 PDF。</p>`
  },
  currentJourney: { title: '本次巡禮', body: '<p>顯示目前所查看巡禮護照的印章進度；進行中的巡禮可繼續打卡。開始或結束定位巡禮與護照封存是不同操作。</p><p>開啟新巡禮護照會封存目前護照並建立新護照；封存不是刪除。</p>' },
  journeyHistory: { title: '歷史巡禮護照', body: '<p>這裡保存已封存的各次巡禮護照及其打卡紀錄。查看歷史護照為唯讀，可再切回目前巡禮；封存不是刪除。</p><p>既有巡禮若顯示「年度待確認」，表示原有紀錄無法可靠判定單一年度，仍會保留，不代表紀錄遺失。</p>' },
  annualMemories: { title: '我的年度朝聖紀念冊', body: '<p>年度封存依同年度合格打卡建立紀念快照，包含收藏進度、成就與選填的啟程、遇見照片及心得。它與依次數保存的歷史巡禮護照不同。</p><p>年度封存不是刪除，不會自動結束目前旅程。首頁照片與封存快照各自保存；之後更換首頁照片不會改變已封存照片。</p>' },
  intellectualProperty: { title: '智慧財產權聲明', body: '<p>《媽祖智慧打卡》為國立佳冬高農師生共同參與開發的文化創新專題作品。系統中受保護的原創文字、設計與圖像，請尊重相關權利人的權益。</p><p>未經相關權利人授權，請勿重製、散布受保護作品或冒用本專題名義；合法使用、法律允許的利用及第三方素材既有授權不受本聲明限制。</p><p>歡迎就合法使用、授權或合作交流，聯絡專題團隊：mazu.checkin.app@gmail.com。使用者仍可正常分享自己的照片、紀念章及 PDF。</p>' },
  privacy: {
    title: '隱私權政策',
    body: `<h3>定位資料</h3><p>定位僅在您主動使用「取得定位」、「開始巡禮」或儲存需驗證的打卡時，由瀏覽器處理。本系統不設帳號，也不將定位資料上傳至伺服器。</p><h3>照片與心得</h3><p>您選擇的照片、心得與打卡時間儲存於此裝置的瀏覽器資料庫。清除瀏覽器網站資料可能造成資料遺失。</p><h3>網站造訪統計</h3><p>正式網站使用 Google Sheets 與 Apps Script 記錄累積造訪次數。為避免短時間重複計數，瀏覽器會暫存一個隨機造訪識別碼最多 8 小時並傳送至統計服務。統計服務不會接收您在 App 輸入的照片、心得、GPS 座標、打卡紀錄或其他內容。</p><h3>外部服務</h3><p>點選地圖導航後會前往 Google Maps；其資料處理方式依 Google 的服務與隱私權政策為準。</p>`
  },
  safety: {
    title: '巡禮安全須知',
    body: `<h3>優先注意安全</h3><ul><li>請勿在行進、騎車、開車或穿越道路時操作手機。</li><li>請遵從交通管制、工作人員與宮廟現場指示。</li><li>定位可能有誤差，請勿因打卡而進入管制區、危險區或影響他人通行。</li></ul><h3>拍照提醒</h3><p>拍攝前請尊重現場規範與他人隱私，避免記錄他人臉部、車牌、住址或其他敏感資訊。</p>`
  },
  survey: {
    title: '朝聖問卷',
    body: `<p>感謝您體驗媽祖智慧打卡！誠摯邀請您分享使用感想，您的寶貴意見將成為學生專題研究與持續改善 App 的重要力量。</p><h3>外部表單提醒</h3><p>按下「前往填寫問卷」後，將開啟 Google 外部表單；問卷資料將依該表單的設定進行處理。</p><p>本系統不會自動傳送您的 GPS 座標、照片、打卡紀錄或其他本機資料至問卷。</p><button type="button" data-external-url="${researchSurvey?.formUrl || ''}">前往填寫問卷</button>`
  },
  about: {
    title: '關於本系統',
    body: `<h3>媽祖智慧打卡</h3><p>《媽祖智慧打卡》是學生專題，參考大甲媽祖遶境行程規劃平日文化巡禮，並非鎮瀾宮或其他宮廟推出的官方服務。</p><p>MAZU SMART CHECK-IN 是學生專題研究與非官方巡禮輔助服務，以手機 PWA 方式提供宮廟探索、個人巡禮紀錄、拍照打卡與數位巡禮紀念章功能，可從瀏覽器安裝至手機主畫面使用。</p><h3>非官方與智慧財產權聲明</h3><p>本系統不代表、不隸屬且未經任何主辦單位、宮廟或政府機關官方發行或授權。宮廟名稱、遶境活動與相關文化資訊僅供辨識、個人巡禮紀錄與文化教育使用；各權利仍歸其權利人所有。</p><p>本系統的數位巡禮紀念章為自行設計的原創數位圖像，僅供個人巡禮紀錄與文化教育使用，並非宮廟官方印章、Logo、符令、證書或活動資格證明。</p><h3>開發原則</h3><p>保留既有美術、導覽與 35 個宮廟站點，採用本機優先的資料保存方式；不需下載 App，也不提供 App Store 或 Google Play 上架版本。</p>`
  }
};

function openInformation(key) {
  if (key === 'survey' && !researchSurvey?.enabled) return;
  const entry = informationEntries[key];
  if (!entry) return;
  $('infoTitle').textContent = entry.title;
  $('infoBody').innerHTML = key === 'about' && window.mazuUpdate
    ? window.mazuUpdate.aboutHtml()
    : entry.body;
  $('infoModal').showModal();
}

function openPilgrimageSurvey(opener = document.activeElement) {
  const dialog = $('pilgrimageSurveyDialog');
  if (!dialog || dialog.open) return;
  const restore = opener instanceof HTMLElement ? opener : null;
  dialog.addEventListener('close', () => restore?.focus(), { once: true });
  dialog.showModal();
  $('pilgrimageSurveyClose')?.focus();
}

function closePilgrimageSurvey() {
  const dialog = $('pilgrimageSurveyDialog');
  if (dialog?.open) dialog.close();
}

$('pilgrimageSurveyClose')?.addEventListener('click', closePilgrimageSurvey);
$('pilgrimageSurveyAcknowledge')?.addEventListener('click', closePilgrimageSurvey);
$('pilgrimageSurveyExperience')?.addEventListener('click', () => {
  closePilgrimageSurvey();
  selectPanel('home');
  window.scrollTo({ top: 0, behavior: 'auto' });
});
$('pilgrimageSurveyFeedback')?.addEventListener('click', () => researchSurvey?.openForm?.());
$('guideSurveyOpen')?.addEventListener('click', () => researchSurvey?.openForm?.());

$('infoClose').onclick = () => $('infoModal').close();

function positionError(error) {
  return ({
    1: '未取得定位權限，請允許網站使用定位後再試。',
    2: '暫時無法取得位置，請確認裝置已開啟定位。',
    3: '定位逾時，請再試一次。'
  })[error.code] || error.message || '定位失敗，請再試一次。';
}

function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('瀏覽器無法使用定位，請透過 HTTPS 網址開啟。'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, locationOptions);
  });
}

function distanceMetres(coords, temple) {
  if (window.mazuGpsStateMachine?.distanceMetres) return window.mazuGpsStateMachine.distanceMetres(coords, temple);
  const rad = degrees => degrees * Math.PI / 180;
  const lat = rad(temple.latitude - coords.latitude);
  const lon = rad(temple.longitude - coords.longitude);
  const a = Math.sin(lat / 2) ** 2 + Math.cos(rad(coords.latitude)) *
    Math.cos(rad(temple.latitude)) * Math.sin(lon / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
}

function updateDistanceDisplays() {
  const validLocation = window.mazuGpsStateMachine?.validPosition(lastPosition, Date.now(), gpsRules);
  document.querySelectorAll('[data-temple-distance]').forEach(node => {
    const temple = templeById(node.dataset.templeDistance);
    const distance = validLocation && temple ? distanceMetres(lastPosition.coords, temple) : null;
    node.textContent = `直線距離：${window.mazuGpsStateMachine?.formatDistance(distance) || '等待有效定位'}`;
  });
}

function showPosition(coords) {
  $('locationMap').href = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent([coords.latitude, coords.longitude].join(','));
  $('locationMap').hidden = false;
}

function renderArrival() {
  $('arrival').hidden = nearby.size === 0;
  $('arrival').replaceChildren();
  for (const arrival of nearby.values()) {
    const { temple, distance, checkinAllowed } = arrival;
    const row = document.createElement('p');
    const message = document.createElement('span');
    message.setAttribute('role', 'status');
    message.textContent = checkinAllowed
      ? `您已接近 ${temple.name}（約 ${Math.round(distance)}m），可在 50 公尺內拍照打卡。`
      : `您已接近 ${temple.name}（約 ${Math.round(distance)}m）；進入 50 公尺內即可拍照打卡。`;
    row.append(message);
    if (checkinAllowed) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.checkin = temple.id;
      button.textContent = '拍照打卡';
      row.append(button);
    }
    $('arrival').append(row);
  }
}

function handleWatch(position) {
  if (!touring || document.hidden) return;
  const { coords } = position;
  lastPosition = position;
  tourStatusFix = position; tourStatusError = false;
  showPosition(coords);
  updateDistanceDisplays();
  const age = Date.now() - position.timestamp;
  if (age < 0 || age > maxLocationAgeMs) {
    $('locationStatus').textContent = '定位資料已超過 30 秒，正在等待新的位置。';
    window.dispatchEvent(new CustomEvent('mazu-location-invalid', { detail: { reason: 'stale', position } }));
    updateTourStatus();
    addDebugEvent('定位略過', `資料過期 ${Math.round(age / 1000)} 秒`);
    renderDebug();
    return;
  }
  if (!Number.isFinite(coords.accuracy) || coords.accuracy < 0 || coords.accuracy > maxAccuracy) {
    $('locationStatus').textContent = '定位精度不足，正在等待更準確的位置。';
    window.dispatchEvent(new CustomEvent('mazu-location-invalid', { detail: { reason: 'accuracy', position } }));
    updateTourStatus();
    addDebugEvent('定位略過', `精度 ${Math.round(coords.accuracy)}m（需 ≤ ${maxAccuracy}m）`);
    renderDebug();
    return;
  }
  $('locationStatus').textContent = '巡禮進行中；300 公尺內會提醒，50 公尺內可拍照打卡。';
  window.dispatchEvent(new CustomEvent('mazu-location-update', { detail: { position, valid: true } }));
  updateTourStatus();
  const eligibleTemples = temples.filter(temple => hasCoordinates(temple) && !records.get(temple.id)?.verified);
  const result = gpsState?.process(position, eligibleTemples) || { reminders: [], closest: null };
  const nearest = result.closest;
  const currentArrival = nearest && nearest.distance <= gpsRules.reminderRadius
    ? { temple: nearest.point, distance: nearest.distance, checkinAllowed: nearest.distance <= radius }
    : null;
  const previous = nearby.values().next().value;
  nearby.clear();
  if (currentArrival) nearby.set(currentArrival.temple.id, currentArrival);
  if (currentArrival?.temple.id !== previous?.temple.id || currentArrival?.checkinAllowed !== previous?.checkinAllowed) renderArrival();
  for (const reminder of result.reminders || []) {
    addDebugEvent('300m 接近提醒', `${reminder.point.name}，距離 ${Math.round(reminder.distance)}m，精度 ${Math.round(coords.accuracy)}m`);
    try { playArrivalSound(); } catch { /* 音效失敗時仍保留文字提醒 */ }
  }
  renderDebug();
}

function stopWatch() {
  window.mazuGpsCoordinator?.stop('formal');
  watchId = null;
  if (restartTimer) window.clearTimeout(restartTimer);
  restartTimer = null;
}

function watchInForeground() {
  stopWatch();
  if (!touring || document.hidden) return;
  $('locationStatus').textContent = '正在取得巡禮位置…';
  const handleError = error => {
    if (!touring || document.hidden) return;
    addDebugEvent('定位錯誤', positionError(error));
    tourStatusFix = null; tourStatusError = true;
    window.dispatchEvent(new CustomEvent('mazu-location-error', { detail: { message: positionError(error), error } }));
    if (error.code === 1) { stopWatch(); window.mazuWakeLock?.stop('formal'); }
    $('locationStatus').textContent = positionError(error);
    updateTourStatus();
    renderDebug();
  };
  const started = window.mazuGpsCoordinator?.start('formal', {
    onPosition: handleWatch, onError: handleError,
    onPreempted: () => { if (touring) endTour(); },
    onPause: () => { tourStatusFix = null; updateTourStatus(); nearby.clear(); renderArrival(); },
    onResume: () => { updateTourStatus(); addDebugEvent('回到前景', '已透過定位協調器恢復定位監看'); }
  }, locationOptions);
  if (!started) { tourStatusError = true; window.mazuWakeLock?.stop('formal'); $('locationStatus').textContent = '目前無法開始定位巡禮。'; }
  updateTourStatus();
}

function endTour() {
  window.mazuAudio?.stop();
  window.mazuWakeLock?.stop('formal');
  touring = false;
  tourStatusFix = null; tourStatusError = false; updateTourStatus();
  if (tourStartedAt) stoppedTourElapsedMs = Date.now() - tourStartedAt;
  tourStartedAt = null;
  stopWatch();
  gpsState?.reset();
  nearby.clear();
  renderArrival();
  $('watchLocation').textContent = '開始巡禮';
  $('locationStatus').textContent = '已停止巡禮定位。';
  addDebugEvent('巡禮', '定位監看已停止');
  renderDebug();
  window.dispatchEvent(new CustomEvent('mazu-tour-state', { detail: { touring: false, elapsedMs: stoppedTourElapsedMs } }));
}

$('locate').onclick = async () => {
  $('locate').disabled = true;
  $('locationStatus').textContent = '正在取得位置…';
  try {
    const position = await currentPosition();
    const { coords } = position;
    lastPosition = position;
    showPosition(coords);
    $('locationStatus').textContent = '已取得目前位置。';
    addDebugEvent('手動定位', `精度 ${Math.round(coords.accuracy)}m`);
  } catch (error) {
    $('locationStatus').textContent = positionError(error);
  } finally {
    $('locate').disabled = false;
  }
};

async function startTour() {
  if (touring) {
    endTour();
    return false;
  }
  if (!navigator.geolocation || !temples.some(hasCoordinates)) {
    $('locationStatus').textContent = '目前無法開始定位巡禮。請確認網站及宮廟資料已載入。';
    return false;
  }
  try { await enableAudio(); window.mazuAudio?.initialize(); } catch { /* A user gesture was offered; unsupported audio must not block pilgrimage. */ }
  touring = true;
  tourStatusFix = null; tourStatusError = false; updateTourStatus();
  tourStartedAt = Date.now();
  stoppedTourElapsedMs = 0;
  gpsState?.reset();
  window.mazuWakeLock?.start('formal');
  $('watchLocation').textContent = '停止巡禮';
  addDebugEvent('巡禮', '使用者啟動定位監看（僅前景）');
  watchInForeground();
  renderDebug();
  window.dispatchEvent(new CustomEvent('mazu-tour-state', { detail: { touring: true, startedAt: tourStartedAt, elapsedMs: 0 } }));
  return true;
}

$('watchLocation').onclick = async () => {
  const started = await startTour();
  if (started) {
    if (document.getElementById('assistant')) selectPanel('assistant');
    else window.addEventListener('mazu-assistant-ready', () => selectPanel('assistant'), { once: true });
  }
};

document.addEventListener('visibilitychange', renderDebug);

async function verifyArrival(temple) {
  const position = await currentPosition();
  const { coords } = position;
  const age = Date.now() - position.timestamp;
  if (age < 0 || age > maxLocationAgeMs) throw new Error('定位資料已超過 30 秒，請重新取得位置後再打卡。');
  if (!Number.isFinite(coords.accuracy) || coords.accuracy < 0 || coords.accuracy > maxAccuracy) throw new Error('定位精度不足，請到空曠處再試。');
  const distance = distanceMetres(coords, temple);
  if (distance > radius) throw new Error(`距離約 ${Math.ceil(distance)} 公尺，請在 50 公尺內打卡。`);
}

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' }) : null;
function reflectionCharacters(value) { return segmenter ? Array.from(segmenter.segment(value), part => part.segment) : Array.from(value); }
function reflectionPreview(id, value) {
  const chars = reflectionCharacters(value), expanded = expandedReflections.has(id);
  const displayed = expanded || chars.length <= 16 ? value : chars.slice(0, 16).join('') + '…';
  const toggle = chars.length > 16 ? `<button type="button" class="reflection-toggle" data-reflection-toggle="${escapeHtml(id)}" aria-expanded="${expanded}">${expanded ? '收合心得' : '展開心得'}</button>` : '';
  return `<p class="reflection">${escapeHtml(displayed)}</p>${toggle}`;
}
function updateReflection() {
  const input = $('reflection');
  const text = segmenter ? Array.from(segmenter.segment(input.value), part => part.segment) : Array.from(input.value);
  $('reflectionCount').textContent = text.length + '／1000 字';
  $('checkinStatus').textContent = text.length > 1000 ? '心得超過 1,000 字，請調整後再儲存；內容未被自動刪除。' : '';
}

function openCheckin(temple) {
  if (currentJourney?.status !== 'active') {
    $('appStatus').textContent = '歷史巡禮護照為唯讀；請切換至進行中的旅程後再打卡。';
    return;
  }
  if (!database) {
    $('appStatus').textContent = '目前無法儲存，請允許網站儲存資料後重新載入。';
    $('appStatus').scrollIntoView({ block: 'center' });
    return;
  }
  selected = temple;
  checkinJourneyId = currentJourney.id;
  removedPhotoSlots = new Set();
  photoSlots.forEach(slot => photoSelectionVersion.set(slot, (photoSelectionVersion.get(slot) || 0) + 1));
  const existing = records.get(temple.id);
  $('checkinForm').reset();
  $('reflection').value = existing?.reflection || '';
  updateReflection();
  $('modalTitle').textContent = temple.name + '・拍照打卡';
  $('checkinMode').textContent = hasCoordinates(temple)
    ? '可立即拍照或從相簿選擇；儲存時將重新驗證是否在 50 公尺內。驗證成功後可獲得印章。'
    : '此站座標待確認，可儲存照片和心得。';
  $('checkinStatus').textContent = '';
  updatePreviews();
  document.documentElement.classList.add('checkin-dialog-open');
  document.body.classList.add('checkin-dialog-open');
  $('modal').showModal();
}

function updatePreviews() {
  clearUrls(previewUrls);
  const existing = records.get(selected?.id);
  photoSlots.forEach(slot => {
    const file = selectedPhoto(slot); const existingPhoto = !removedPhotoSlots.has(slot) ? existing?.photos?.[slot - 1] : null;
    const blob = file || existingPhoto; const preview = $('preview' + slot); const state = $('photoState' + slot); const remove = document.querySelector(`[data-photo-remove="${slot}"]`);
    preview.hidden = !blob;
    if (blob) preview.src = photoUrl(blob, previewUrls);
    else preview.removeAttribute('src');
    state.textContent = blob ? (file ? '已選擇新照片' : '保留既有照片') : '尚未選擇照片';
    remove.hidden = !blob;
  });
}

async function resizePhoto(file) {
  if (!file || !String(file.type || '').startsWith('image/')) throw new Error('請選擇有效的圖片檔案。');
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.src = url;
    await img.decode();
    const ratio = Math.min(1, 1440 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(new Error('照片處理失敗。')), 'image/jpeg', 0.82));
  } catch {
    throw new Error('無法讀取這張照片，請改用瀏覽器支援的圖片格式。');
  } finally {
    URL.revokeObjectURL(url);
  }
}

$('reflection').addEventListener('input', event => {
  if (!event.isComposing) updateReflection();
});
$('reflection').addEventListener('compositionend', updateReflection);
function selectedPhoto(slot) { return $(`photo${slot}Camera`).files[0] || $(`photo${slot}Album`).files[0]; }
function choosePhoto(slot, source) {
  if (!$(source).files[0]) return;
  const other = source.endsWith('Camera') ? `photo${slot}Album` : `photo${slot}Camera`;
  $(other).value = '';
  removedPhotoSlots.delete(slot);
  photoSelectionVersion.set(slot, (photoSelectionVersion.get(slot) || 0) + 1);
  updatePreviews();
}
function removePhoto(slot) {
  $(`photo${slot}Camera`).value = ''; $(`photo${slot}Album`).value = '';
  removedPhotoSlots.add(slot);
  photoSelectionVersion.set(slot, (photoSelectionVersion.get(slot) || 0) + 1);
  updatePreviews();
}
document.addEventListener('click', event => {
  if (!event.target.closest('#checkinForm')) return;
  const trigger = event.target.closest('[data-photo-trigger]');
  if (trigger) $(trigger.dataset.photoTrigger)?.click();
  const remove = event.target.closest('[data-photo-remove]');
  if (remove) removePhoto(Number(remove.dataset.photoRemove));
});
photoSlots.forEach(slot => {
  $(`photo${slot}Camera`).addEventListener('change', () => choosePhoto(slot, `photo${slot}Camera`));
  $(`photo${slot}Album`).addEventListener('change', () => choosePhoto(slot, `photo${slot}Album`));
});
$('cancel').onclick = () => $('modal').close();
$('modal').addEventListener('cancel', event => {
  if ($('confirm').disabled) event.preventDefault();
});
$('modal').addEventListener('close', () => {
  clearUrls(previewUrls);
  document.documentElement.classList.remove('checkin-dialog-open');
  document.body.classList.remove('checkin-dialog-open');
});

$('checkinForm').onsubmit = async event => {
  event.preventDefault();
  if ($('confirm').disabled || !selected) return;
  const existing = records.get(selected.id);
  const photoSnapshots = photoSlots.map(slot => ({ slot, file: selectedPhoto(slot), existing: !removedPhotoSlots.has(slot) ? existing?.photos?.[slot - 1] : null, version: photoSelectionVersion.get(slot) }));
  if (!photoSnapshots[0].file && !photoSnapshots[0].existing) {
    $('checkinStatus').textContent = '請先拍攝或選擇第一張照片。';
    return;
  }
  updateReflection();
  const reflection = $('reflection').value.trim();
  if (reflectionCharacters(reflection).length > 1000) {
    $('checkinStatus').textContent = '心得超過 1,000 字，請調整後再儲存；內容未被自動刪除。';
    return;
  }
  const verified = hasCoordinates(selected);
  const fields = [...document.querySelectorAll('.photo-action,.photo-remove,.photo-file-input'), $('reflection'), $('confirm'), $('cancel')];
  fields.forEach(element => { element.disabled = true; });
  try {
    if (!currentJourney || currentJourney.status !== 'active' || currentJourney.id !== checkinJourneyId) throw new Error('巡禮工作階段已變更，請重新開啟打卡。');
    $('checkinStatus').textContent = '正在處理照片…';
    const photos = (await Promise.all(photoSnapshots.map(item => item.file ? resizePhoto(item.file) : item.existing))).filter(Boolean);
    if (photoSnapshots.some(item => photoSelectionVersion.get(item.slot) !== item.version)) throw new Error('照片已變更，請確認預覽後再儲存。');
    if (verified) {
      $('checkinStatus').textContent = '正在驗證打卡位置…';
      await verifyArrival(selected);
    }
    const visit = { id: selected.id, photos, reflection, time: new Date().toISOString(), verified };
    const isNewFormalCheckin = verified && !existing;
    try {
      await window.mazuJourneys.saveVisit(currentJourney, visit);
    } catch {
      throw new Error('無法儲存紀錄，請檢查裝置剩餘空間後再試。');
    }
    records.set(visit.id, visit);
    addDebugEvent('打卡成功', `${selected.name}，GPS 驗證 ${verified ? '通過' : '未使用座標'}`);
    if (nearby.delete(visit.id)) renderArrival();
    $('modal').close();
    $('appStatus').textContent = verified ? '打卡完成，已收集這一站的印章。' : '已儲存這一站的參拜紀錄。';
    render();
    selectPanel(touring ? 'assistant' : (verified ? 'stamps' : 'records'));
    if (isNewFormalCheckin) {
      const stampCeremony = window.mazuPassport?.showCeremony(selected);
      const offerSurvey = () => {};
      const continueAfterStamp = () => {
        if (window.mazuAchievementUi?.afterCheckin) window.mazuAchievementUi.afterCheckin(offerSurvey);
        else offerSurvey();
      };
      if (stampCeremony?.open) stampCeremony.addEventListener('close', continueAfterStamp, { once: true });
      else continueAfterStamp();
    }
  } catch (error) {
    $('checkinStatus').textContent = positionError(error);
  } finally {
    fields.forEach(element => { element.disabled = false; });
  }
};

async function removeVisit(id) {
  if (currentJourney?.status !== 'active') return;
  if (!database || !window.confirm('確定移除這一站的紀錄及已取得的印章？')) return;
  try {
    await window.mazuJourneys.removeVisit(currentJourney.id, id);
    records.delete(id);
    render();
  } catch {
    $('appStatus').textContent = '無法移除紀錄，請再試一次。';
  }
}

if ($('debugToggle')) $('debugToggle').onclick = () => { $('debugPanel').hidden = false; renderDebug(); };
if ($('debugClose')) $('debugClose').onclick = () => { $('debugPanel').hidden = true; };
if ($('enableAudio')) $('enableAudio').onclick = async () => {
  try { await enableAudio(); $('appStatus').textContent = '提醒音效已啟用；僅於頁面保持前景時播放。'; }
  catch (error) { $('appStatus').textContent = `無法啟用音效：${error.message}`; addDebugEvent('音效錯誤', error.message); }
  renderDebug();
};
if ($('testAudio')) $('testAudio').onclick = async () => {
  try { if (!audioEnabled) await enableAudio(); playArrivalSound(); addDebugEvent('音效測試', '已要求播放前景測試音'); }
  catch (error) { addDebugEvent('音效錯誤', error.message); }
  renderDebug();
};
if ($('wakeLock')) $('wakeLock').onclick = () => setWakeLock(!wakeLockSentinel);
if ($('exportDebug')) $('exportDebug').onclick = () => {
  const payload = { format: 'mazu-ios-field-debug', version: 1, exportedAt: new Date().toISOString(), userAgent: navigator.userAgent, standalone: isStandalone(), location: lastPosition ? { latitude: lastPosition.coords.latitude, longitude: lastPosition.coords.longitude, accuracy: lastPosition.coords.accuracy, timestamp: lastPosition.timestamp } : null, events: debugEvents };
  const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })); link.download = `mazu-ios-field-debug-${new Date().toISOString().replace(/[:.]/g, '-')}.json`; link.click(); window.setTimeout(() => URL.revokeObjectURL(link.href), 1000); addDebugEvent('匯出', '已建立本機 JSON 測試紀錄');
};
loadDebugEvents();
renderDebug();

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { panel, checkin, remove, stamp, info, share } = button.dataset;
  if (panel) selectPanel(panel);
  if (button.dataset.city) {
    city = button.dataset.city;
    render();
  }
  if (checkin) openCheckin(templeById(checkin));
  if (remove) removeVisit(remove);
  if (share) {
    const temple = temples.find(item => item.id === share);
    const visit = records.get(share);
    if (temple && visit?.verified) {
      const completed = temples.filter(item => records.get(item.id)?.verified).length;
      window.mazuShare?.open({ temple, visit, completed, total: temples.length });
    }
    return;
  }
  if (button.dataset.reflectionToggle) {
    const id = button.dataset.reflectionToggle;
    expandedReflections.has(id) ? expandedReflections.delete(id) : expandedReflections.add(id);
    render();
  }
  if (stamp) {
    selectPanel('records');
    $('record-' + stamp)?.focus();
  }
  if (button.dataset.externalUrl) {
    const form = window.open(button.dataset.externalUrl, '_blank', 'noopener,noreferrer');
    if (form) form.opener = null;
  }
  if (info) openInformation(info);
});

document.addEventListener('mazu-passport-ready', render);
document.addEventListener('mazu-culture-ready', render);
document.addEventListener('mazu-passport-record', event => {
  selectPanel('records');
  $('record-' + event.detail)?.focus();
});
document.addEventListener('mazu-switch-journey', event => { loadJourney(event.detail).catch(error => { $('appStatus').textContent = error.message; }); });

$('search').addEventListener('input', render);
const wakeLockScript = document.createElement('script');
wakeLockScript.src = './wake-lock-manager.js';
wakeLockScript.onload = () => {
const coordinatorScript = document.createElement('script');
coordinatorScript.src = './gps-coordinator.js';
coordinatorScript.onload = () => {
  const trendEngineScript = document.createElement('script');
  trendEngineScript.src = './pilgrimage-trend-engine.js';
  trendEngineScript.onload = () => {
  const readinessScript = document.createElement('script');
  readinessScript.src = './readiness-status.js';
  readinessScript.onload = () => {
  const assistantScript = document.createElement('script');
  assistantScript.src = './pilgrimage-assistant.js';
  document.head.append(assistantScript);
  };
  document.head.append(readinessScript);
  };
  document.head.append(trendEngineScript);
};
document.head.append(coordinatorScript);
};
document.head.append(wakeLockScript);
initialize().catch(error => { $('appStatus').textContent = error.message; });
