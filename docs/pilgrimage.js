const $ = id => document.getElementById(id);
const radius = 50;
const maxAccuracy = 30;
const locationOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };
const photoInputs = ['photo1', 'photo2'];
const records = new Map();
const reminders = new Set();
const nearby = new Map();
const previewUrls = [];
const recordUrls = [];
let temples = [];
let city = '全部';
let selected;
let watchId = null;
let touring = false;
let database;
let installPrompt;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('mazu-pilgrimage', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('visits', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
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
  try {
    const old = JSON.parse(localStorage.getItem('mazu_demo_checkins_v2') || '{}');
    for (const [id, entry] of Object.entries(old || {})) {
      if (entry) records.set(id, { id, time: entry.time, legacy: true });
    }
  } catch {}
  try {
    database = await openDatabase();
    for (const visit of await useStore('readonly', store => store.getAll())) {
      if (visit.deleted) records.delete(visit.id);
      else records.set(visit.id, visit);
    }
  } catch {
    database = null;
    $('appStatus').textContent = '無法開啟本機資料庫。請允許網站儲存資料後重新載入。';
  }
  render();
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
  const detail = recordOnly ? `
    <p class="muted">打卡時間：${escapeHtml(visit.legacy ? visit.time : dateText(visit.time))}</p>
    <div class="record-photos">${(visit.photos || []).map((blob, i) =>
      `<img loading="lazy" src="${photoUrl(blob, recordUrls)}" alt="打卡照片 ${i + 1}">`).join('')}</div>
    ${visit.reflection ? `<p class="reflection">${escapeHtml(visit.reflection)}</p>` : ''}` : '';
  const action = recordOnly ? `<button data-remove="${escapeHtml(temple.id)}">取消紀錄</button>`
    : `<button data-checkin="${escapeHtml(temple.id)}">${hasCoordinates(temple) ? '拍照打卡' : '記錄參拜'}</button>`;
  return `<article class="card" ${recordOnly ? `id="record-${escapeHtml(temple.id)}" tabindex="-1"` : ''}>
    <div class="card-top"><div class="temple-icon">⛩️</div><div>
      <h3>${escapeHtml(temple.name)}</h3><div class="muted">📍 ${escapeHtml(temple.city)}・${escapeHtml(temple.district)}</div>
    </div></div>
    ${temple.address ? `<div class="muted">${escapeHtml(temple.address)}</div>` : ''}
    ${temple.notes ? `<span class="chip">${escapeHtml(temple.notes)}</span>` : ''}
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
}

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
  const rad = degrees => degrees * Math.PI / 180;
  const lat = rad(temple.latitude - coords.latitude);
  const lon = rad(temple.longitude - coords.longitude);
  const a = Math.sin(lat / 2) ** 2 + Math.cos(rad(coords.latitude)) *
    Math.cos(rad(temple.latitude)) * Math.sin(lon / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
}

function showPosition(coords) {
  $('locationMap').href = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent([coords.latitude, coords.longitude].join(','));
  $('locationMap').hidden = false;
}

function renderArrival() {
  $('arrival').hidden = nearby.size === 0;
  $('arrival').replaceChildren();
  for (const temple of nearby.values()) {
    const row = document.createElement('p');
    const message = document.createElement('span');
    message.setAttribute('role', 'status');
    message.textContent = `您已接近 ${temple.name}，可以拍照打卡。`;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.checkin = temple.id;
    button.textContent = '拍照打卡';
    row.append(message, button);
    $('arrival').append(row);
  }
}

function handleWatch({ coords }) {
  if (!touring || document.hidden) return;
  showPosition(coords);
  if (coords.accuracy > maxAccuracy) {
    $('locationStatus').textContent = '定位精度不足，正在等待更準確的位置。';
    return;
  }
  $('locationStatus').textContent = '巡禮進行中，接近已開放站點時會提醒。';
  let changed = false;
  for (const temple of temples.filter(hasCoordinates)) {
    if (distanceMetres(coords, temple) <= radius) {
      if (!reminders.has(temple.id) && !records.get(temple.id)?.verified) {
        reminders.add(temple.id);
        nearby.set(temple.id, temple);
        changed = true;
      }
    } else if (nearby.delete(temple.id)) {
      changed = true;
    }
  }
  if (changed) renderArrival();
}

function stopWatch() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
}

function watchInForeground() {
  stopWatch();
  if (!touring || document.hidden) return;
  $('locationStatus').textContent = '正在取得巡禮位置…';
  watchId = navigator.geolocation.watchPosition(handleWatch, error => {
    if (!touring || document.hidden) return;
    if (error.code === 1) endTour();
    $('locationStatus').textContent = positionError(error);
  }, locationOptions);
}

function endTour() {
  touring = false;
  stopWatch();
  nearby.clear();
  renderArrival();
  $('watchLocation').textContent = '開始巡禮';
  $('locationStatus').textContent = '已停止巡禮定位。';
}

$('locate').onclick = async () => {
  $('locate').disabled = true;
  $('locationStatus').textContent = '正在取得位置…';
  try {
    const { coords } = await currentPosition();
    showPosition(coords);
    $('locationStatus').textContent = '已取得目前位置。';
  } catch (error) {
    $('locationStatus').textContent = positionError(error);
  } finally {
    $('locate').disabled = false;
  }
};

$('watchLocation').onclick = () => {
  if (touring) {
    endTour();
    return;
  }
  if (!navigator.geolocation || !temples.some(hasCoordinates)) {
    $('locationStatus').textContent = '目前無法開始定位巡禮。請確認網站及宮廟資料已載入。';
    return;
  }
  touring = true;
  reminders.clear();
  $('watchLocation').textContent = '停止巡禮';
  watchInForeground();
};

document.addEventListener('visibilitychange', () => {
  if (!touring) return;
  if (document.hidden) {
    stopWatch();
    nearby.clear();
    renderArrival();
  } else {
    watchInForeground();
  }
});
window.addEventListener('pagehide', stopWatch);
window.addEventListener('pageshow', event => {
  if (event.persisted && touring) watchInForeground();
});

async function verifyArrival(temple) {
  const { coords } = await currentPosition();
  if (coords.accuracy > maxAccuracy) throw new Error('定位精度不足，請到空曠處再試。');
  const distance = distanceMetres(coords, temple);
  if (distance > radius) throw new Error(`距離約 ${Math.ceil(distance)} 公尺，請在 50 公尺內打卡。`);
}

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' }) : null;
function updateReflection() {
  const input = $('reflection');
  const text = segmenter ? Array.from(segmenter.segment(input.value), part => part.segment) : Array.from(input.value);
  if (text.length > 100) input.value = text.slice(0, 100).join('');
  $('reflectionCount').textContent = `${Math.min(text.length, 100)}／100 字`;
}

function openCheckin(temple) {
  if (!database) {
    $('appStatus').textContent = '目前無法儲存，請允許網站儲存資料後重新載入。';
    $('appStatus').scrollIntoView({ block: 'center' });
    return;
  }
  selected = temple;
  const existing = records.get(temple.id);
  $('checkinForm').reset();
  $('reflection').value = existing?.reflection || '';
  updateReflection();
  $('modalTitle').textContent = temple.name + '・拍照打卡';
  $('checkinMode').textContent = hasCoordinates(temple)
    ? '儲存時將驗證是否在 50 公尺內。驗證成功後可獲得印章。'
    : '此站座標待確認，可儲存照片和心得。';
  $('checkinStatus').textContent = '';
  updatePreviews();
  $('modal').showModal();
}

function updatePreviews() {
  clearUrls(previewUrls);
  const existing = records.get(selected?.id);
  photoInputs.forEach((id, index) => {
    const blob = $(id).files[0] || existing?.photos?.[index];
    const preview = $('preview' + (index + 1));
    preview.hidden = !blob;
    if (blob) preview.src = photoUrl(blob, previewUrls);
    else preview.removeAttribute('src');
  });
}

async function resizePhoto(file) {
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
photoInputs.forEach(id => $(id).addEventListener('change', updatePreviews));
$('cancel').onclick = () => $('modal').close();
$('modal').addEventListener('cancel', event => {
  if ($('confirm').disabled) event.preventDefault();
});
$('modal').addEventListener('close', () => clearUrls(previewUrls));

$('checkinForm').onsubmit = async event => {
  event.preventDefault();
  if ($('confirm').disabled || !selected) return;
  const existing = records.get(selected.id);
  const files = photoInputs.map(id => $(id).files[0]);
  if (!files[0] && !existing?.photos?.[0]) {
    $('checkinStatus').textContent = '請先拍攝或選擇第一張照片。';
    return;
  }
  updateReflection();
  const reflection = $('reflection').value.trim();
  const verified = hasCoordinates(selected);
  const fields = [...photoInputs.map($), $('reflection'), $('confirm'), $('cancel')];
  fields.forEach(element => { element.disabled = true; });
  try {
    $('checkinStatus').textContent = '正在處理照片…';
    const photos = (await Promise.all(files.map((file, i) =>
      file ? resizePhoto(file) : existing?.photos?.[i]))).filter(Boolean);
    if (verified) {
      $('checkinStatus').textContent = '正在驗證打卡位置…';
      await verifyArrival(selected);
    }
    const visit = { id: selected.id, photos, reflection, time: new Date().toISOString(), verified };
    try {
      await useStore('readwrite', store => store.put(visit));
    } catch {
      throw new Error('無法儲存紀錄，請檢查裝置剩餘空間後再試。');
    }
    records.set(visit.id, visit);
    if (nearby.delete(visit.id)) renderArrival();
    $('modal').close();
    $('appStatus').textContent = verified ? '打卡完成，已收集這一站的印章。' : '已儲存這一站的參拜紀錄。';
    render();
    selectPanel(verified ? 'stamps' : 'records');
  } catch (error) {
    $('checkinStatus').textContent = positionError(error);
  } finally {
    fields.forEach(element => { element.disabled = false; });
  }
};

async function removeVisit(id) {
  if (!database || !window.confirm('確定移除這一站的紀錄及已取得的印章？')) return;
  try {
    await useStore('readwrite', store => store.put({ id, deleted: true }));
    records.delete(id);
    render();
  } catch {
    $('appStatus').textContent = '無法移除紀錄，請再試一次。';
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { panel, checkin, remove, stamp } = button.dataset;
  if (panel) selectPanel(panel);
  if (button.dataset.city) {
    city = button.dataset.city;
    render();
  }
  if (checkin) openCheckin(templeById(checkin));
  if (remove) removeVisit(remove);
  if (stamp) {
    selectPanel('records');
    $('record-' + stamp)?.focus();
  }
});

$('search').addEventListener('input', render);
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('install').hidden = false;
});
$('install').onclick = async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  $('install').hidden = true;
};

initialize().catch(error => { $('appStatus').textContent = error.message; });
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(console.warn));
}
