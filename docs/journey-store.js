(() => {
  const DB = 'mazu-pilgrimage';
  const VERSION = 2;
  const BACKUP_FORMAT = 'mazu-pilgrimage-backup';
  const BACKUP_VERSION = 3;
  const STORY_KIND = 'pilgrimage-story';
  const STORY_SCHEMA_VERSION = 1;
  const STORY_PREFIX = 'pilgrimage-story:';
  const HOME_STORY_KEY = 'home-pilgrimage-story:v1';
  const ANNUAL_ARCHIVE_PREFIX = 'annual-archive:';
  const ANNUAL_SETTINGS_KEY = 'annual-archive-settings';
  const ANNUAL_CLOCK_KEY = 'annual-archive-clock';
  const ANNUAL_HOLD_KEY = 'annual-baseline-hold';
  const PERSONAL_KEY='personal-settings:v1';
  const PERSONAL_LEGACY_KEY='personal-settings-legacy-baseline:v1';
  const PERSONAL_FIELDS=['mazu_passport_feedback_v1','mazu_passport_name_v1','mazu-audio-settings-v1'];
  function validateBaselineHold(row) {
    if (!isObject(row) || row.key!==ANNUAL_HOLD_KEY || !validStoryYear(row.year) || typeof row.confirmedAt!=='string' || !Number.isFinite(Date.parse(row.confirmedAt)) || Object.keys(row).some(key=>!['key','year','confirmedAt'].includes(key))) throw new Error('年度基準保護資料格式不正確。');
    return row;
  }
  const STORY_MOODS = {
    departure: new Set(['期待', '興奮', '好奇', '平靜', '祈願', '其他']),
    encounter: new Set(['感恩', '喜悅', '感動', '不捨', '成長', '其他'])
  };
  let db;

  const clone = value => JSON.parse(JSON.stringify(value));
  const id = () => `journey-${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
  const transactionErrors = new WeakMap();
  const tx = (stores, mode, work) => new Promise((resolve, reject) => {
    const transaction = db.transaction(stores, mode);
    let result;
    try { result = work(transaction); } catch (error) { transaction.abort(); reject(error); return; }
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transactionErrors.get(transaction) || transaction.error || new Error('資料交易失敗。'));
    transaction.onabort = () => reject(transactionErrors.get(transaction) || transaction.error || new Error('資料交易已回復。'));
  });
  const request = action => new Promise((resolve, reject) => {
    action.onsuccess = () => resolve(action.result);
    action.onerror = () => reject(action.error);
  });
  const getAll = store => request(store.getAll());
  const get = (store, key) => request(store.get(key));
  const sameYear = visits => {
    const years = [...new Set(visits.map(v => new Date(v.time).getFullYear()).filter(Number.isFinite))];
    return years.length === 1 ? years[0] : null;
  };
  const stable = value => JSON.stringify(value, (key, item) => {
    // Blob contents are immutable. Type and size let transaction-time
    // comparisons detect the normal cross-tab photo replacement case without
    // serialising personal photos into a comparison string.
    if (typeof Blob !== 'undefined' && item instanceof Blob) return { __mazuBlob: [item.type, item.size] };
    return item && typeof item === 'object' && !Array.isArray(item)
      ? Object.keys(item).sort().reduce((out, name) => (out[name] = item[name], out), {}) : item;
  });
  const valid = visit => Boolean(visit?.verified && !visit.deleted);
  const isObject = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
  const text = (value, max = 5000) => typeof value === 'string' && value.length <= max;
  const imageData = value => typeof value === 'string' && /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value);
  const blobToDataUrl = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('照片無法加入備份。'));
    reader.readAsDataURL(blob);
  });
  const dataUrlToBlob = async value => {
    if (!imageData(value)) throw new Error('備份含有不合法的照片資料。');
    const response = await fetch(value);
    return response.blob();
  };
  const taiwanYear = () => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Taipei', year: 'numeric' }).format(new Date()));
  const validStoryYear = year => Number.isInteger(year) && year >= 1900 && year <= 9999;
  const storyKey = year => `${STORY_PREFIX}${year}`;
  const annualArchiveKey = year => `${ANNUAL_ARCHIVE_PREFIX}${year}`;
  function validateAnnualMarker(row) {
    if (!isObject(row) || !validStoryYear(row.year) || row.schemaVersion !== 1 || !['annual-deleted','annual-recreated'].includes(row.kind) || row.key !== `${row.kind}:${row.year}` || typeof row.deletedAt !== 'string' || !Number.isFinite(Date.parse(row.deletedAt))) throw new Error('年度刪除紀錄格式不正確。');
    const allowed = row.kind === 'annual-recreated' ? ['key','kind','schemaVersion','year','deletedAt','recreatedAt'] : ['key','kind','schemaVersion','year','deletedAt'];
    if (Object.keys(row).some(key => !allowed.includes(key)) || (row.kind === 'annual-recreated' && (typeof row.recreatedAt !== 'string' || !Number.isFinite(Date.parse(row.recreatedAt))))) throw new Error('年度刪除紀錄包含無法處理的資料。');
    return row;
  }
  const annualMetaRow = row => row?.kind === STORY_KIND && typeof row.key === 'string' && row.key.startsWith(STORY_PREFIX) ||
    row?.kind === 'annual-archive' || typeof row?.key === 'string' && row.key.startsWith(ANNUAL_ARCHIVE_PREFIX) ||
    typeof row?.key === 'string' && (row.key.startsWith('annual-deleted:') || row.key.startsWith('annual-recreated:')) ||
    row?.key === ANNUAL_SETTINGS_KEY || row?.key === ANNUAL_CLOCK_KEY || row?.key === ANNUAL_HOLD_KEY || row?.key === HOME_STORY_KEY || row?.key === PERSONAL_KEY || row?.key === PERSONAL_LEGACY_KEY ||
    typeof row?.key==='string' && /^(annual-artwork:|fixed-asset-set:|fixed-asset-blob:)/.test(row.key);
  const assertNoPhotoStage = rows => { if(rows.some(row=>row?.kind==='home-photo-stage' || typeof row?.key==='string' && row.key.startsWith('home-photo-stage:'))) throw new Error('偵測到尚未釐清的照片保護資料，已暫停備份或還原。請保留網站資料並尋求協助。'); };
  const validStorySide = side => Object.prototype.hasOwnProperty.call(STORY_MOODS, side);
  const isImageBlob = value => value instanceof Blob && /^image\/(?:jpeg|png|webp)$/i.test(value.type || '') && value.size > 0 && value.size <= 12 * 1024 * 1024;
  async function verifyRecoveryImage(blob) {
    if(!isImageBlob(blob))throw new Error('照片保護資料格式不正確。');
    const url=URL.createObjectURL(blob);
    try{const img=new Image();await new Promise((ok,no)=>{img.onload=()=>img.naturalWidth&&img.naturalHeight?ok():no(new Error('照片無法解碼。'));img.onerror=()=>no(new Error('照片無法解碼。'));img.src=url});if(typeof img.decode==='function')await img.decode()}
    catch(error){console.warn('照片保護資料解碼失敗',error.name,error.message);throw new Error('照片保護資料無法解碼，已停止備份或還原，原資料仍保留。',{cause:error})}
    finally{URL.revokeObjectURL(url)}
  }
  const defaultTransform = () => ({ x: 0, y: 0, scale: 1 });
  const newRevision = () => crypto.randomUUID();
  // A blank is recognised only when explicitly created by this application and
  // contains no unknown fields, sides or other personal content.
  const systemBlankStory = row => Boolean(row && row.systemBlank === true &&
    row.kind === STORY_KIND && row.schemaVersion === STORY_SCHEMA_VERSION &&
    validStoryYear(row.year) && row.key === storyKey(row.year) &&
    row.departure === null && row.encounter === null &&
    Object.keys(row).every(key => ['key','kind','schemaVersion','year','createdAt','updatedAt','departure','encounter','systemBlank','revision'].includes(key)));
  const bounded = (value, min, max, fallback) => Number.isFinite(value) && value >= min && value <= max ? value : fallback;
  const normalizeTransform = value => ({ x: bounded(value?.x, -80, 80, 0), y: bounded(value?.y, -80, 80, 0), scale: bounded(value?.scale, 0.01, 4, 1) });
  const hasSmallCrop = row => [row?.departure?.transform, row?.encounter?.transform, row?.stampTransform, row?.story?.departure?.transform, row?.story?.encounter?.transform].some(value => Number.isFinite(value?.scale) && value.scale < 1);
  const hasAssistantCrop = row => [row?.departure,row?.encounter,row?.story?.departure,row?.story?.encounter].some(side=>side && Object.prototype.hasOwnProperty.call(side,'assistantTransform'));
  const validAssistantTransform = value => isObject(value) && Object.keys(value).length===3 && Object.keys(value).every(k=>['x','y','scale'].includes(k)) && Number.isFinite(value.x) && value.x>=-80 && value.x<=80 && Number.isFinite(value.y) && value.y>=-80 && value.y<=80 && Number.isFinite(value.scale) && value.scale>=.01 && value.scale<=4;

  function normalizeStorySide(side, value) {
    if (value == null) return null;
    if (!validStorySide(side) || !isObject(value)) throw new Error('朝聖故事資料格式不正確。');
    const mood = value.mood == null ? '' : value.mood;
    const reflection = value.reflection == null ? '' : value.reflection;
    if (!text(mood, 16) || (mood && !STORY_MOODS[side].has(mood))) throw new Error('朝聖故事心情資料不正確。');
    if (!text(reflection, 1000)) throw new Error('朝聖故事心得資料不正確。');
    if (value.photo != null && !isImageBlob(value.photo)) throw new Error('朝聖故事照片資料不正確。');
    if (Object.prototype.hasOwnProperty.call(value,'assistantTransform') && (side!=='departure' || !validAssistantTransform(value.assistantTransform))) throw new Error('巡禮助手構圖資料不正確。');
    return { photo: value.photo || null, mood, reflection, transform: normalizeTransform(value.transform), ...(value.assistantTransform ? {assistantTransform:{...value.assistantTransform}} : {}), updatedAt: text(value.updatedAt, 80) ? value.updatedAt : new Date().toISOString() };
  }

  function normalizeStory(value) {
    if (!isObject(value) || value.kind !== STORY_KIND || value.schemaVersion !== STORY_SCHEMA_VERSION || !validStoryYear(value.year) || value.key !== storyKey(value.year) || !text(value.createdAt, 80) || !text(value.updatedAt, 80)) {
      throw new Error('朝聖故事資料格式不正確。');
    }
    return {
      key: value.key,
      kind: STORY_KIND,
      schemaVersion: STORY_SCHEMA_VERSION,
      year: value.year,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
      departure: normalizeStorySide('departure', value.departure),
      encounter: normalizeStorySide('encounter', value.encounter)
    };
  }

  const hasStoryContent = side => Boolean(side && (side.photo || side.mood || side.reflection));
  const makeStory = year => {
    const now = new Date().toISOString();
    return { key: storyKey(year), kind: STORY_KIND, schemaVersion: STORY_SCHEMA_VERSION, year, createdAt: now, updatedAt: now, departure: null, encounter: null };
  };

  function buildJourney(temples, options = {}) {
    const now = new Date().toISOString();
    return { id: id(), year: options.year ?? new Date().getFullYear(), name: options.name || `${options.year ?? new Date().getFullYear()} 年巡禮`, createdAt: now, firstCheckinAt: null, lastCheckinAt: null, completedAt: null, archivedAt: null, status: 'active', templeSnapshot: clone(temples), templeDataVersion: options.templeDataVersion || 'current', targetCount: temples.length, certificate: null, schemaVersion: 1 };
  }

  async function open() {
    if (db) return db;
    db = await new Promise((resolve, reject) => {
      const openRequest = indexedDB.open(DB, VERSION);
      openRequest.onupgradeneeded = () => {
        const database = openRequest.result;
        if (!database.objectStoreNames.contains('visits')) database.createObjectStore('visits', { keyPath: 'id' });
        if (!database.objectStoreNames.contains('journeys')) database.createObjectStore('journeys', { keyPath: 'id' });
        if (!database.objectStoreNames.contains('journeyVisits')) {
          const store = database.createObjectStore('journeyVisits', { keyPath: 'key' });
          store.createIndex('journeyId', 'journeyId', { unique: false });
        }
        if (!database.objectStoreNames.contains('journeyCertificates')) database.createObjectStore('journeyCertificates', { keyPath: 'journeyId' });
        // V1.8 reuses this existing v2 store; no destructive database upgrade is needed.
        if (!database.objectStoreNames.contains('journeyMeta')) database.createObjectStore('journeyMeta', { keyPath: 'key' });
      };
      openRequest.onsuccess = () => resolve(openRequest.result);
      openRequest.onerror = () => reject(openRequest.error);
    });
    return db;
  }

  function validatePersonalRow(row) {
    if(!isObject(row)||row.key!==PERSONAL_KEY||row.schemaVersion!==1||Object.keys(row).some(k=>!['key','schemaVersion','values'].includes(k))||!isObject(row.values)||Object.keys(row.values).some(k=>!PERSONAL_FIELDS.includes(k)||typeof row.values[k]!=='string'||row.values[k].length>10000)) throw new Error('個人設定資料格式不正確。');
    return row;
  }
  const personalNotify = () => { window.dispatchEvent(new Event('mazu-personal-settings-changed')); try { const channel=new BroadcastChannel('mazu-personal-settings');channel.postMessage('changed');channel.close(); } catch {} };
  function readLegacyPersonal(){return Object.fromEntries(PERSONAL_FIELDS.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v!==null));}
  async function ensurePersonalSettings() {
    await open();let result=null,reason=null;
    try { await tx(['journeyMeta'],'readwrite',t=>{const store=t.objectStore('journeyMeta'),r=store.get(PERSONAL_KEY),b=store.get(PERSONAL_LEGACY_KEY);let remaining=2;const check=()=>{if(--remaining)return;try{if(b.result){if(b.result.schemaVersion!==1||!isObject(b.result.values))throw new Error('個人設定遷移紀錄不正確。');if(r.result)result=validatePersonalRow(r.result);return;}const legacy=readLegacyPersonal();if(Object.values(legacy).some(v=>v.length>10000))throw new Error('原有個人設定過大，無法安全遷移。');if(stable(readLegacyPersonal())!==stable(legacy))throw new Error('遷移期間舊設定已變更，請重新嘗試更新。');if(r.result)result=validatePersonalRow(r.result);else if(Object.keys(legacy).length){result={key:PERSONAL_KEY,schemaVersion:1,values:legacy};store.add(result)}store.add({key:PERSONAL_LEGACY_KEY,schemaVersion:1,values:legacy})}catch(error){reason=error;t.abort()}};r.onsuccess=check;b.onsuccess=check}); } catch(error) { throw reason || error; } return result;
  }
  try { const channel=new BroadcastChannel('mazu-personal-settings'); channel.onmessage=()=>window.dispatchEvent(new Event('mazu-personal-settings-changed')); } catch {}
  async function getPersonalSettings(){const row=await ensurePersonalSettings();return row?clone(row.values):{};}
  async function setPersonalSetting(key,value,expected){
    if(!PERSONAL_FIELDS.includes(key)||typeof value!=='string'||value.length>10000)throw new Error('個人設定格式不正確。');
    await ensurePersonalSettings();await tx(['journeyMeta'],'readwrite',t=>{const store=t.objectStore('journeyMeta'),r=store.get(PERSONAL_KEY),b=store.get(PERSONAL_LEGACY_KEY);let remaining=2;const check=()=>{if(--remaining)return;try{if(!b.result || b.result.schemaVersion!==1)throw new Error('個人設定遷移紀錄不正確。');const row=r.result?validatePersonalRow(r.result):{key:PERSONAL_KEY,schemaVersion:1,values:{}};if(expected!==undefined && (row.values[key]??null)!==expected)throw new Error('設定已在其他視窗變更。');store.put({...row,values:{...row.values,[key]:value}})}catch{t.abort()}};r.onsuccess=check;b.onsuccess=check});personalNotify();
  }

  async function initialize(temples) {
    await open();
    const journeys = await tx(['journeys'], 'readonly', t => getAll(t.objectStore('journeys')));
    if (journeys.length) return ensureSingleActive(temples);
    const legacy = await tx(['visits'], 'readonly', t => getAll(t.objectStore('visits')));
    let browserLegacy = {};
    try { browserLegacy = JSON.parse(localStorage.getItem('mazu_demo_checkins_v2') || '{}'); } catch {}
    const retained = [...legacy.filter(v => !v.deleted), ...Object.entries(browserLegacy).filter(([, value]) => value).map(([entryId, value]) => ({ id: entryId, ...value, legacy: true }))];
    const deduped = [...new Map(retained.map(v => [v.id, v])).values()];
    const year = sameYear(deduped);
    const journey = buildJourney(temples, { year, name: year ? `${year} 年既有巡禮` : '既有巡禮（年度待確認）', templeDataVersion: 'legacy-v1' });
    if (deduped.length) {
      const times = deduped.map(v => v.time).filter(Boolean).sort();
      journey.firstCheckinAt = times[0] || null;
      journey.lastCheckinAt = times[times.length - 1] || null;
    }
    await tx(['journeys', 'journeyVisits', 'journeyMeta'], 'readwrite', t => {
      t.objectStore('journeys').put(journey);
      deduped.forEach(v => t.objectStore('journeyVisits').put({ ...v, key: `${journey.id}:${v.id}`, journeyId: journey.id, templeId: v.id, migratedFrom: 'legacy-v1' }));
      t.objectStore('journeyMeta').put({ key: 'migration-v2', completedAt: new Date().toISOString(), sourceCount: deduped.length });
    });
    return journey;
  }

  const list = async () => (await tx(['journeys'], 'readonly', t => getAll(t.objectStore('journeys')))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  async function ensureSingleActive(temples) {
    const current = (await list()).find(journey => journey.status === 'active');
    if (current) return current;
    const next = buildJourney(temples);
    await tx(['journeys'], 'readwrite', t => t.objectStore('journeys').put(next));
    return next;
  }
  const active = async () => (await list()).find(journey => journey.status === 'active');
  const visits = async journeyId => (await tx(['journeyVisits'], 'readonly', t => getAll(t.objectStore('journeyVisits')))).filter(visit => visit.journeyId === journeyId && !visit.deleted);
  const certificates = async () => tx(['journeyCertificates'], 'readonly', t => getAll(t.objectStore('journeyCertificates')));

  async function saveVisit(journey, visit) {
    const entry = { ...visit, key: `${journey.id}:${visit.id}`, journeyId: journey.id, templeId: visit.id };
    await tx(['journeyVisits', 'journeys', 'journeyMeta'], 'readwrite', t => {
      const clock=t.objectStore('journeyMeta').get(ANNUAL_CLOCK_KEY);
      const previous=t.objectStore('journeyVisits').get(entry.key);
      let remaining=2;
      const ready=()=>{
        if (--remaining) return;
        const recordedYear=window.mazuAnnualArchivePolicy?.taiwanYear(visit.time);
        const deviceTime=new Date();
        const deviceYear=window.mazuAnnualArchivePolicy?.taiwanYear(deviceTime);
        const write=unanchored=>{
          if (previous.result?.annualTimeUncertain === true || unanchored || clock.result && (!validStoryYear(clock.result.highestYear) || !recordedYear || !deviceYear || deviceYear !== clock.result.highestYear || recordedYear > clock.result.highestYear)) entry.annualTimeUncertain=true;
          if (validStoryYear(previous.result?.annualAssignedYear) && previous.result.time === visit.time && entry.annualTimeUncertain !== true) entry.annualAssignedYear=previous.result.annualAssignedYear;
          else if (previous.result?.annualAssignedYear != null) { delete entry.annualAssignedYear; entry.annualTimeUncertain=true; }
          t.objectStore('journeyVisits').put(entry);
          t.objectStore('journeys').put({ ...journey, firstCheckinAt: journey.firstCheckinAt || visit.time, lastCheckinAt: visit.time });
        };
        if (clock.result || !window.mazuAnnualArchiveStore?.testGate) { write(false); return; }
        const rows=t.objectStore('journeyMeta').getAll(), allVisits=t.objectStore('journeyVisits').getAll(); let left=2;
        const finish=()=>{if (--left) return; write(rows.result.some(row=>row?.kind===STORY_KIND && validStoryYear(row.year) && row.year<deviceYear) || allVisits.result.some(row=>{const y=window.mazuAnnualArchivePolicy?.taiwanYear(row.time);return row?.verified===true && !row.deleted && y && y<deviceYear;}));};
        rows.onsuccess=finish; allVisits.onsuccess=finish;
      };
      clock.onsuccess=ready; previous.onsuccess=ready;
    });
    window.dispatchEvent(new CustomEvent('mazu-annual-visit-changed', { detail:{year:window.mazuAnnualArchivePolicy?.taiwanYear(visit.time)} }));
    return entry;
  }
  async function removeVisit(journeyId, templeId) {
    await tx(['journeyVisits'], 'readwrite', t => t.objectStore('journeyVisits').put({ key: `${journeyId}:${templeId}`, journeyId, templeId, id: templeId, deleted: true }));
  }
  async function archiveAndCreate(current, options) {
    const next = buildJourney(options.temples, options);
    await tx(['journeys'], 'readwrite', t => {
      t.objectStore('journeys').put({ ...current, status: 'archived', archivedAt: new Date().toISOString(), completedAt: options.completedAt || current.completedAt || null });
      t.objectStore('journeys').put(next);
    });
    return next;
  }
  async function saveCertificate(journey, certificate) {
    if (!journey?.id || !isObject(certificate)) throw new Error('無法儲存紀念證書。');
    const entry = { journeyId: journey.id, createdAt: new Date().toISOString(), ...clone(certificate) };
    await tx(['journeys', 'journeyCertificates'], 'readwrite', t => {
      t.objectStore('journeyCertificates').put(entry);
      t.objectStore('journeys').put({ ...journey, certificate: { createdAt: entry.createdAt, name: entry.name || '' } });
    });
    return entry;
  }
  async function deleteArchivedJourney(journeyId) {
    const journey = await tx(['journeys'], 'readonly', t => get(t.objectStore('journeys'), journeyId));
    if (!journey) throw new Error('找不到指定旅程。');
    if (journey.status !== 'archived') throw new Error('僅能刪除已封存的歷史旅程。');
    await tx(['journeys', 'journeyVisits', 'journeyCertificates'], 'readwrite', t => {
      const index = t.objectStore('journeyVisits').index('journeyId');
      const cursor = index.openCursor(IDBKeyRange.only(journeyId));
      cursor.onsuccess = event => { const row = event.target.result; if (row) { row.delete(); row.continue(); } };
      t.objectStore('journeyCertificates').delete(journeyId);
      t.objectStore('journeys').delete(journeyId);
    });
  }

  function validateHomeStory(row) {
    if(!isObject(row)||row.key!==HOME_STORY_KEY||row.kind!=='home-pilgrimage-story'||row.schemaVersion!==1||!text(row.revision,100)||!row.revision||!Object.prototype.hasOwnProperty.call(row,'departure')||!Object.prototype.hasOwnProperty.call(row,'encounter')) throw new Error('首頁照片資料格式不正確。');
    for(const side of ['departure','encounter']) if(row[side]!==null) normalizeStorySide(side,row[side]);
    return row;
  }
  async function getHomeStory() {
    await open();let result=null;
    await tx(['journeyMeta'],'readwrite',t=>{const store=t.objectStore('journeyMeta'),h=store.get(HOME_STORY_KEY),y=store.getAll();let left=2;const ready=()=>{if(--left)return;try{if(h.result){result=validateHomeStory(h.result);return;}const clock=y.result.find(row=>row.key===ANNUAL_CLOCK_KEY);if(clock && !validStoryYear(clock.highestYear))throw new Error('年度資料無法確認。');const year=clock?.highestYear || taiwanYear();if(!clock && y.result.some(row=>row?.kind===STORY_KIND && validStoryYear(row.year) && row.year!==year))throw new Error('既有年度基準尚未確認，暫停遷移首頁照片。');const original=y.result.find(row=>row.key===storyKey(year));if(original && (original.departure || original.encounter)){normalizeStory(original);result={key:HOME_STORY_KEY,kind:'home-pilgrimage-story',schemaVersion:1,revision:newRevision(),departure:original.departure||null,encounter:original.encounter||null};store.add(result)}}catch(error){transactionErrors.set(t,error);t.abort()}};h.onsuccess=ready;y.onsuccess=ready});
    return result;
  }
  async function inspectPhotoProtection() {
    await open();
    const rows=await tx(['journeyMeta'],'readonly',t=>getAll(t.objectStore('journeyMeta')));
    return {pending:rows.filter(row=>row?.kind==='home-photo-stage' || typeof row?.key==='string' && row.key.startsWith('home-photo-stage:')).length};
  }
  async function updateHomeSide(side,value,expectedRevision,remove) {
    if(!validStorySide(side))throw new Error('首頁照片資料不正確。');if(!remove&&!isObject(value))throw new Error('首頁照片資料格式不正確。');if(!remove&&Object.prototype.hasOwnProperty.call(value,'photo')){if(value.photo==null||!isImageBlob(value.photo))throw new Error('照片無效，原照片未變更。');const url=URL.createObjectURL(value.photo);try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=()=>img.naturalWidth&&img.naturalHeight?resolve():reject(new Error('照片無法解碼，原照片未變更。'));img.onerror=()=>reject(new Error('照片無法解碼，原照片未變更。'));img.src=url});if(typeof img.decode==='function')await img.decode()}catch(error){console.warn('首頁照片驗證失敗',error.name,error.message);throw new Error('照片無法解碼，原照片未變更。')}finally{URL.revokeObjectURL(url)}}const prior=await getHomeStory();let staged=null;if(!remove&&Object.prototype.hasOwnProperty.call(value,'photo')&&prior?.[side]?.photo){if((prior.revision||null)!==(expectedRevision||null))throw new Error('首頁照片已在其他頁面變更，請重新開啟。');const key='home-photo-stage:'+newRevision();try{await tx(['journeyMeta'],'readwrite',t=>t.objectStore('journeyMeta').add({key,kind:'home-photo-stage',schemaVersion:1,photo:value.photo,previous:prior[side],side,previousRevision:prior.revision}));const row=await tx(['journeyMeta'],'readonly',t=>get(t.objectStore('journeyMeta'),key));if(!row||!isImageBlob(row.photo))throw new Error('新照片儲存驗證失敗，原照片未變更。');const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');if(await hash(row.photo)!==await hash(value.photo))throw new Error('新照片儲存驗證失敗，原照片未變更。');const url=URL.createObjectURL(row.photo);try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=()=>img.naturalWidth&&img.naturalHeight?resolve():reject(new Error('新照片讀取失敗，原照片未變更。'));img.onerror=()=>reject(new Error('新照片讀取失敗，原照片未變更。'));img.src=url});if(typeof img.decode==='function')await img.decode()}finally{URL.revokeObjectURL(url)}staged={key,photo:row.photo};value={...value,photo:row.photo}}catch(error){console.warn('新照片儲存驗證失敗，保留可能存在的照片副本',error.name,error.message);throw error}}let result=null;
    try{await tx(['journeyMeta','journeyVisits'],'readwrite',t=>{const store=t.objectStore('journeyMeta'),all=store.getAll(),visits=t.objectStore('journeyVisits').getAll();let remaining=2;const ready=()=>{if(--remaining)return;try{const rows=all.result,current=rows.find(row=>row.key===HOME_STORY_KEY),base=current?validateHomeStory(current):{key:HOME_STORY_KEY,kind:'home-pilgrimage-story',schemaVersion:1,revision:null,departure:null,encounter:null};if((base.revision||null)!==(expectedRevision||null))throw new Error('首頁照片已在其他頁面變更，請重新開啟。');const old=base[side];const merged=remove?null:{...(old||{}),...value};const normalized=remove?null:normalizeStorySide(side,merged);const nextSide=remove?(old?{...old,photo:null,transform:defaultTransform(),updatedAt:new Date().toISOString()}:null):{...(old||{}),...normalized};result={...base,[side]:nextSide,revision:newRevision()};store.put(result);
      const year=taiwanYear(),clock=rows.find(row=>row.key===ANNUAL_CLOCK_KEY),deleted=rows.some(row=>row.key==='annual-deleted:'+year),annual=rows.find(row=>row.key===storyKey(year));
      const hasOlder=rows.some(row=>row?.kind===STORY_KIND&&validStoryYear(row.year)&&row.year<year)||visits.result.some(row=>{const y=window.mazuAnnualArchivePolicy?.taiwanYear(row.time);return row?.verified===true&&!row.deleted&&y&&y<year});
      if((clock?.highestYear===year||(!clock&&!hasOlder))&&!deleted&&annual){normalizeStory(annual);const oldAnnual=annual[side];const nextAnnual=nextSide?{...(oldAnnual||{}),...nextSide}:(oldAnnual?{...oldAnnual,photo:null,transform:defaultTransform(),updatedAt:new Date().toISOString()}:null);store.put({...annual,[side]:nextAnnual,systemBlank:false,updatedAt:new Date().toISOString(),revision:newRevision()});}
    }catch(error){transactionErrors.set(t,error);t.abort()}};all.onsuccess=ready;visits.onsuccess=ready});}catch(error){if(staged)console.warn('照片交易未完成，保留照片副本',error.name,error.message);throw error}if(staged){try{const saved=await getHomeStory();if(saved.revision!==result.revision)throw new Error('照片已在其他頁面變更，保留原照片以供檢查。');const actual=saved[side]?.photo;if(!isImageBlob(actual))throw new Error('新照片回讀失敗，已保留原照片以供檢查。');const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');if(await hash(actual)!==await hash(staged.photo))throw new Error('新照片回讀驗證失敗，已保留原照片以供檢查。');const url=URL.createObjectURL(actual);try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=()=>img.naturalWidth&&img.naturalHeight?resolve():reject(new Error('新照片回讀解碼失敗。'));img.onerror=()=>reject(new Error('新照片回讀解碼失敗。'));img.src=url});if(typeof img.decode==='function')await img.decode()}finally{URL.revokeObjectURL(url)}await tx(['journeyMeta'],'readwrite',t=>{const store=t.objectStore('journeyMeta'),request=store.get(HOME_STORY_KEY);request.onsuccess=()=>{if(request.result?.revision===result.revision)store.delete(staged.key)}})}catch(error){console.warn('照片寫入後驗證失敗，保留原照片',error.name,error.message);throw new Error('照片寫入後驗證失敗；已保留原照片，請勿刪除網站資料。',{cause:error})}}window.dispatchEvent(new CustomEvent('mazu-home-story-changed'));return result;
  }
  const saveHomeStorySide=(side,value,expectedRevision)=>updateHomeSide(side,value,expectedRevision,false);
  const deleteHomeStorySide=(side,expectedRevision)=>updateHomeSide(side,null,expectedRevision,true);

  async function getPilgrimageStory(year = taiwanYear()) {
    if (!validStoryYear(year)) throw new Error('朝聖故事年度不正確。');
    const row = await tx(['journeyMeta'], 'readonly', t => get(t.objectStore('journeyMeta'), storyKey(year)));
    return row ? normalizeStory(row) : null;
  }
  async function ensurePilgrimageStory(year = taiwanYear()) {
    if (!validStoryYear(year)) throw new Error('朝聖故事年度不正確。');
    let result;
    await tx(['journeyMeta', 'journeyVisits'], 'readwrite', t => {
      const store = t.objectStore('journeyMeta');
      const req = store.get(storyKey(year));
      const deleted = store.get(`annual-deleted:${year}`);
      const clock = store.get(ANNUAL_CLOCK_KEY);
      const rows = store.getAll(), visits = t.objectStore('journeyVisits').getAll();
      let remaining = 5;
      const ready = () => {
        if (--remaining) return;
        try {
          // A deletion marker, including a malformed one, must fail closed.
          // Explicit recreation is a separate transaction, not initialization.
          if (deleted.result !== undefined) { result = null; return; }
          if (clock.result && (!validStoryYear(clock.result.highestYear) || year > clock.result.highestYear)) { result = null; return; }
          if (!clock.result && window.mazuAnnualArchiveStore?.testGate && (rows.result.some(row=>row?.kind===STORY_KIND && validStoryYear(row.year) && row.year<year) || visits.result.some(row=>{const y=window.mazuAnnualArchivePolicy?.taiwanYear(row.time);return row?.verified===true && !row.deleted && y && y<year;}))) { result = null; return; }
          if (req.result) result = normalizeStory(req.result);
          else { const row = { ...makeStory(year), systemBlank: true, revision: newRevision() }; store.add(row); result = normalizeStory(row); }
        } catch { t.abort(); }
      };
      req.onsuccess = ready;
      deleted.onsuccess = ready;
      clock.onsuccess = ready;
      rows.onsuccess = ready;
      visits.onsuccess = ready;
    });
    return result;
  }
  // Assign an opaque revision to pre-existing story rows without changing their
  // contents, so the import transaction can detect writes since its preview.
  async function readStoryRowsWithRevisions() {
    const rows = [];
    await tx(['journeyMeta'], 'readwrite', t => {
      const store = t.objectStore('journeyMeta');
      const cursor = store.openCursor();
      cursor.onsuccess = event => {
        const entry = event.target.result;
        if (!entry) return;
        let row = entry.value;
        if (row?.kind === STORY_KIND && typeof row.key === 'string' && row.key.startsWith(STORY_PREFIX)) {
          if (!text(row.revision, 100) || !row.revision) { row = { ...row, revision: newRevision() }; entry.update(row); }
          rows.push(row);
        }
        entry.continue();
      };
    });
    return rows;
  }
  async function listPilgrimageStories() {
    const rows = await tx(['journeyMeta'], 'readonly', t => getAll(t.objectStore('journeyMeta')));
    return rows.filter(row => row?.kind === STORY_KIND && typeof row.key === 'string' && row.key.startsWith(STORY_PREFIX)).map(row => {
      const allowed = ['key','kind','schemaVersion','year','createdAt','updatedAt','departure','encounter','systemBlank','revision'];
      const sideAllowed = ['photo','mood','reflection','transform','updatedAt','assistantTransform'];
      if (Object.keys(row).some(key => !allowed.includes(key)) || ['departure','encounter'].some(side => row[side] && Object.keys(row[side]).some(key => !sideAllowed.includes(key)))) {
        throw new Error('年度故事包含此版本無法完整備份的資料，已停止備份以保護內容。');
      }
      return normalizeStory(row);
    }).sort((a, b) => b.year - a.year);
  }
  async function savePilgrimageStorySide(year, side, value) {
    if (!validStoryYear(year) || !validStorySide(side)) throw new Error('朝聖故事資料不正確。');
    const normalizedSide = normalizeStorySide(side, value);
    const key = storyKey(year);
    let next;
    await tx(['journeyMeta', 'journeyVisits'], 'readwrite', t => {
      const store = t.objectStore('journeyMeta');
      const read = store.get(key);
      const archive = store.get(annualArchiveKey(year));
      const deleted = store.get(`annual-deleted:${year}`);
      const clock = store.get(ANNUAL_CLOCK_KEY);
      const rows = store.getAll(), visits=t.objectStore('journeyVisits').getAll();
      let remaining = 6;
      const ready = () => {
        if (--remaining) return;
        try {
          if (deleted.result !== undefined) throw new Error('年度紀念冊已刪除。');
          if (clock.result && (!validStoryYear(clock.result.highestYear) || year > clock.result.highestYear)) throw new Error('新年度尚待確認。');
          if (!clock.result && window.mazuAnnualArchiveStore?.testGate && (rows.result.some(row=>row?.kind===STORY_KIND && validStoryYear(row.year) && row.year<year) || visits.result.some(row=>{const y=window.mazuAnnualArchivePolicy?.taiwanYear(row.time);return row?.verified===true && !row.deleted && y && y<year;}))) throw new Error('既有年度基準尚未確認。');
          if (archive.result && (!window.mazuAnnualArchiveStore?.editingTestGate() || archive.result.status !== 'unsealed' || read.result?.userUnsealed !== true)) throw new Error('年度資料仍為封存狀態或尚未開放編輯。');
          if (!archive.result && read.result?.userUnsealed === true) throw new Error('年度封存資料不一致。');
          const base = read.result ? { ...normalizeStory(read.result), ...read.result } : makeStory(year);
          const preservedSide = read.result?.[side] ? { ...read.result[side], ...normalizedSide } : normalizedSide;
          next = { ...base, systemBlank: false, [side]: preservedSide, updatedAt: new Date().toISOString(), revision: newRevision() };
          store.put(next);
        } catch { t.abort(); }
      };
      read.onsuccess = ready;
      archive.onsuccess = ready;
      deleted.onsuccess = ready;
      clock.onsuccess = ready;
      rows.onsuccess = ready;
      visits.onsuccess = ready;
    });
    window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail: { year } }));
    return next;
  }
  async function deletePilgrimageStorySide(year, side) {
    if (!validStoryYear(year) || !validStorySide(side)) throw new Error('朝聖故事資料不正確。');
    const key = storyKey(year);
    let next = null;
    await tx(['journeyMeta'], 'readwrite', t => {
      const store = t.objectStore('journeyMeta');
      const read = store.get(key);
      const archive = store.get(annualArchiveKey(year));
      const deleted = store.get(`annual-deleted:${year}`);
      let remaining = 3;
      const ready = () => {
        if (--remaining) return;
        try {
          if (deleted.result !== undefined) throw new Error('年度紀念冊已刪除。');
          if (archive.result && (!window.mazuAnnualArchiveStore?.editingTestGate() || archive.result.status !== 'unsealed' || read.result?.userUnsealed !== true)) throw new Error('年度資料仍為封存狀態或尚未開放編輯。');
          if (!archive.result && read.result?.userUnsealed === true) throw new Error('年度封存資料不一致。');
          if (!read.result) return;
          const base = { ...normalizeStory(read.result), ...read.result };
          const current = base[side];
          if (!current?.photo) { next = base; return; }
          next = { ...base, [side]: { ...current, photo: null, transform: defaultTransform(), updatedAt: new Date().toISOString() }, updatedAt: new Date().toISOString(), revision: newRevision() };
          // Keep other/unknown fields; they can contain newer personal data.
          store.put(next);
        } catch { t.abort(); }
      };
      read.onsuccess = ready;
      archive.onsuccess = ready;
      deleted.onsuccess = ready;
    });
    window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail: { year } }));
    return next;
  }

  async function exportStorySide(side) {
    if (!side) return null;
    return { mood: side.mood, reflection: side.reflection, transform: { ...side.transform }, ...(side.assistantTransform ? {assistantTransform:{...side.assistantTransform}} : {}), updatedAt: side.updatedAt, photo: side.photo ? await blobToDataUrl(side.photo) : null };
  }
  async function exportStory(story) {
    return { key: story.key, kind: STORY_KIND, schemaVersion: STORY_SCHEMA_VERSION, year: story.year, createdAt: story.createdAt, updatedAt: story.updatedAt, departure: await exportStorySide(story.departure), encounter: await exportStorySide(story.encounter) };
  }
  async function normalizeBackupStorySide(side, value) {
    if (value == null) return null;
    if (!isObject(value)) throw new Error('朝聖故事資料格式不正確。');
    const copy = { ...value };
    if (copy.photo != null) copy.photo = await dataUrlToBlob(copy.photo);
    return normalizeStorySide(side, copy);
  }
  async function normalizeBackupStory(value) {
    if (!isObject(value) || value.kind !== STORY_KIND || value.schemaVersion !== STORY_SCHEMA_VERSION || !validStoryYear(value.year) || value.key !== storyKey(value.year) || !text(value.createdAt, 80) || !text(value.updatedAt, 80)) {
      throw new Error('朝聖故事資料格式不正確。');
    }
    return { key: value.key, kind: STORY_KIND, schemaVersion: STORY_SCHEMA_VERSION, year: value.year, createdAt: value.createdAt, updatedAt: value.updatedAt, departure: await normalizeBackupStorySide('departure', value.departure), encounter: await normalizeBackupStorySide('encounter', value.encounter) };
  }

  // Unknown image-bearing fields in a visit cannot safely be classified as
  // temple photos or personal data. Reject instead of silently dropping them.
  function assertSafeMemorialVisit(visit) {
    if (!isObject(visit) || Object.prototype.hasOwnProperty.call(visit,'photosOmitted') || (visit.photos !== undefined && !Array.isArray(visit.photos))) throw new Error('打卡資料含有無法安全備份的欄位。');
    const seen=new WeakSet();
    const check=value=>{if(value instanceof Blob)throw new Error('打卡資料包含無法辨識的照片引用，已停止備份。');if(!value || typeof value!=='object')return;if(seen.has(value))throw new Error('打卡資料結構無法安全備份。');seen.add(value);for(const key of Object.keys(value))check(value[key]);};
    for(const key of Object.keys(visit))if(key!=='photos')check(visit[key]);
  }

  async function backup(journeyId, options={}) {
    if(!journeyId) { await ensurePersonalSettings(); await getHomeStory(); }
    // Read the guard and all backup sources under one transaction so an
    // overlapping archive write cannot produce a misleading partial backup.
    const [allJourneys, allVisits, allCertificates, allMeta] = await tx(
      ['journeys', 'journeyVisits', 'journeyCertificates', 'journeyMeta'], 'readonly',
      t => Promise.all(['journeys', 'journeyVisits', 'journeyCertificates', 'journeyMeta'].map(name => getAll(t.objectStore(name))))
    );
    if(journeyId) assertNoPhotoStage(allMeta);
    const assetRows=allMeta.filter(row=>typeof row?.key==='string' && /^(annual-artwork:|fixed-asset-set:|fixed-asset-blob:)/.test(row.key));
    const hasAssetSemantics=assetRows.length>0 || allMeta.some(row=>row?.kind==='annual-archive' && Object.prototype.hasOwnProperty.call(row,'artworkVersion'));
    if (!journeyId && hasAssetSemantics && !assetRows.length) throw new Error('年度素材引用缺失，已停止備份。');
    const uncertainVisits = allVisits.some(row => row?.annualTimeUncertain === true || row?.annualAssignedYear != null);
    if (allVisits.some(row=>(row?.annualTimeUncertain !== undefined && typeof row.annualTimeUncertain !== 'boolean') || row?.annualAssignedYear != null && (!validStoryYear(row.annualAssignedYear) || row.annualTimeUncertain !== false))) throw new Error('年度確認資料不正確，未產生備份。');
    const smallCrop = allMeta.some(row => (row?.kind === STORY_KIND || row?.kind === 'annual-archive' || row?.key === HOME_STORY_KEY) && hasSmallCrop(row));
    const assistantCrop=allMeta.some(row=>(row?.kind===STORY_KIND||row?.kind==='annual-archive'||row?.key===HOME_STORY_KEY)&&hasAssistantCrop(row));
    const annualPresent = !journeyId;
    const annualExportTest = true;
    if (annualPresent && !annualExportTest) {
      throw new Error('年度封存資料尚未納入完整備份，此次未產生備份檔，請保留此裝置資料。');
    }
    const journeys = journeyId ? allJourneys.filter(journey => journey.id === journeyId) : allJourneys;
    const kept = journeys.filter(Boolean);
    const ids = new Set(kept.map(journey => journey.id));
    if (journeyId && allVisits.some(row=>ids.has(row.journeyId) && (row.annualTimeUncertain === true || row.annualAssignedYear != null))) throw new Error('此旅程包含年度待釐清資料，請使用朝聖紀念備份。');
    const exportedVisits = [];
    for(const visit of allVisits.filter(visit=>ids.has(visit.journeyId))) { if (!journeyId) assertSafeMemorialVisit(visit); exportedVisits.push({ ...clone(visit), photos: journeyId ? await Promise.all((visit.photos || []).map(blobToDataUrl)) : [], ...(!journeyId ? {photosOmitted:true} : {}) }); }
    const full = !journeyId;
    const storyRows = allMeta.filter(row => row?.kind === STORY_KIND && typeof row.key === 'string' && row.key.startsWith(STORY_PREFIX));
    const allowed = ['key','kind','schemaVersion','year','createdAt','updatedAt','departure','encounter','systemBlank','revision'];
    const sideAllowed = ['photo','mood','reflection','transform','updatedAt','assistantTransform'];
    const safeStories = storyRows.map(row => {
      if (annualPresent && annualExportTest) return normalizeStory(row);
      if (Object.keys(row).some(key => !allowed.includes(key)) || ['departure','encounter'].some(side => row[side] && Object.keys(row[side]).some(key => !sideAllowed.includes(key)))) throw new Error('年度故事包含此版本無法完整備份的資料，已停止備份以保護內容。');
      return normalizeStory(row);
    });
    const pilgrimageStories = full ? await Promise.all(safeStories.map(exportStory)) : [];
    if (annualPresent && annualExportTest) {
      const codec = window.mazuAnnualBackupCodec;
      if (!codec) throw new Error('年度備份模組無法載入，未產生備份檔。');
      const archives = allMeta.filter(row => row?.kind === 'annual-archive' || (typeof row?.key === 'string' && row.key.startsWith('annual-archive:')));
      const optionalAnnualPhotos = archives.some(row => ['departure','encounter'].some(side => row.story?.[side] === null || row.story?.[side]?.photo === null));
      const setting = allMeta.find(row => row?.key === 'annual-archive-settings');
      const clock = allMeta.find(row => row?.key === 'annual-archive-clock');
      const annualData = {
        schemaVersion: 1,
        stories: await Promise.all(storyRows.map(codec.encodeStory)),
        archives: await Promise.all(archives.map(row => { for(const visit of row.visits || []) assertSafeMemorialVisit(visit); return codec.encodeArchive({...row,visits:row.visits.map(v=>({...v,photos:[],photosOmitted:true}))}); })),
        settings: setting ? codec.validateSettings(setting) : null,
        clock: clock ? codec.validateClock(clock) : null
      };
      const recovery=allMeta.filter(row=>row?.kind==='home-photo-stage' || typeof row?.key==='string' && row.key.startsWith('home-photo-stage:'));
      if(recovery.length){
        const ids=new Set(),valid=[],quarantine=[],omissions=[];
        for(const row of recovery){
          if(!isObject(row)||row.kind!=='home-photo-stage'||row.schemaVersion!==1||typeof row.key!=='string'||!row.key.startsWith('home-photo-stage:')||ids.has(row.key)||!validStorySide(row.side)||typeof row.previousRevision!=='string'||!(row.photo instanceof Blob)||!isObject(row.previous)||!(row.previous.photo instanceof Blob))throw new Error('照片保護資料格式無法安全備份。');
          ids.add(row.key);
          let raw,rawDecoded;try{raw=await codec.encodeQuarantine(row);rawDecoded=await codec.decodeQuarantine(raw)}catch(error){if(error.code!=='PHOTO_BYTES_UNREADABLE')throw error;omissions.push({key:row.key,side:row.side,path:error.photoPath,reason:'unreadable'});continue}
          let imagesValid=true;try{await verifyRecoveryImage(rawDecoded.photo);await verifyRecoveryImage(rawDecoded.previous.photo)}catch{imagesValid=false}
          if(imagesValid){const value=await codec.encodeRecoveryValue(rawDecoded),decoded=await codec.decodeRecoveryValue(value);if(stable(await recordComparable(decoded))!==stable(await recordComparable(rawDecoded)))throw new Error('照片保護資料備份驗證失敗。');valid.push({value,photoHash:await blobFingerprint(rawDecoded.photo),previousHash:await blobFingerprint(rawDecoded.previous.photo)})}
          else quarantine.push({value:raw,digest:await jsonFingerprint(raw)});
        }
        if(valid.length>100||quarantine.length>100||omissions.length>100||omissions.some(item=>typeof item.path!=='string'||item.path.length>500))throw new Error('照片保護資料超出可安全備份的範圍。');
        if(omissions.length){const approved=Array.isArray(options.approvedPhotoOmissions)?options.approvedPhotoOmissions:[];if(stable(approved)!==stable(omissions)){const error=new Error('部分照片保護資料無法讀取；可另行確認產生部分救援備份。');error.code='PARTIAL_PHOTO_RESCUE_REQUIRED';error.omissions=omissions;throw error}annualData.partialPhotoRescueSemantics=1;annualData.partialPhotoRescueOmissions=omissions}
        if(valid.length){annualData.photoRecoverySemantics=1;annualData.photoRecovery=valid}
        if(quarantine.length){annualData.quarantinedPhotoSemantics=1;annualData.quarantinedPhotos=quarantine}
      }
      const markers = allMeta.filter(row => typeof row?.key === 'string' && (row.key.startsWith('annual-deleted:') || row.key.startsWith('annual-recreated:'))).map(validateAnnualMarker);
      annualData.omittedTemplePhotosSemantics=1;
      const home=allMeta.find(row=>row?.key===HOME_STORY_KEY);
      if(home){annualData.homePhotoSemantics=1;annualData.homeStory=await codec.encodeHome(validateHomeStory(home));}
      const personal=allMeta.find(row=>row?.key===PERSONAL_KEY);
      if(personal){annualData.personalSettingsSemantics=1;annualData.personalSettings=clone(validatePersonalRow(personal));}
      if (markers.length) annualData.markers = markers;
      if (uncertainVisits) annualData.uncertainVisitSemantics = 1;
      if (assistantCrop) annualData.assistantCropSemantics = 1;
      if (optionalAnnualPhotos) annualData.optionalAnnualPhotosSemantics = 1;
      if (assetRows.length) {
        const codec=window.mazuFixedAssetCodec;
        if (!codec) throw new Error('年度素材備份模組無法載入。');
        const sets=assetRows.filter(row=>row.key.startsWith('fixed-asset-set:'));
        const blobs=assetRows.filter(row=>row.key.startsWith('fixed-asset-blob:'));
        const refs=assetRows.filter(row=>row.key.startsWith('annual-artwork:'));
        if (sets.length+blobs.length+refs.length!==assetRows.length) throw new Error('年度素材資料不完整。');
        const validKeys=(row,keys)=>Object.keys(row).sort().join(',')===[...keys].sort().join(',');
        const byHash=new Map();
        for(const row of blobs){
          if (!validKeys(row,['key','kind','schemaVersion','hash','blob']) || row.kind!=='fixed-asset-blob' || row.schemaVersion!==1 || !/^[a-f0-9]{64}$/.test(row.hash) || row.key!==`fixed-asset-blob:${row.hash}` || !(row.blob instanceof Blob) || byHash.has(row.hash)) throw new Error('固定素材內容格式不正確。');
          byHash.set(row.hash,await blobToDataUrl(row.blob));
        }
        const outputSets=[],used=new Set(),versions=new Set();
        for(const row of sets){
          if (!validKeys(row,['key','kind','schemaVersion','version','refs']) || row.kind!=='fixed-asset-set' || row.schemaVersion!==1 || !/^sha256:[a-f0-9]{64}$/.test(row.version) || row.key!==`fixed-asset-set:${row.version}` || versions.has(row.version) || !isObject(row.refs)) throw new Error('固定素材集合格式不正確。');
          const selected=Object.create(null);
          for(const hash of Object.values(row.refs)){if (!byHash.has(hash)) throw new Error('固定素材引用缺少圖檔。'); selected[hash]=byHash.get(hash);used.add(hash);}
          await codec.decode({schemaVersion:1,assetSetVersion:row.version,refs:row.refs,blobs:selected});
          versions.add(row.version);outputSets.push({assetSetVersion:row.version,refs:row.refs});
        }
        const years=[];
        for(const row of refs){
          if (!validKeys(row,['key','kind','schemaVersion','year','version']) || row.kind!=='annual-artwork' || row.schemaVersion!==1 || !validStoryYear(row.year) || row.key!==`annual-artwork:${row.year}` || !versions.has(row.version) || !archives.some(archive=>archive.year===row.year && archive.key===`annual-archive:${row.year}`) || years.some(item=>item.year===row.year)) throw new Error('年度素材引用不完整。');
          years.push({year:row.year,version:row.version});
        }
        for(const archive of archives) if (Object.prototype.hasOwnProperty.call(archive,'artworkVersion') && !years.some(item=>item.year===archive.year && item.version===archive.artworkVersion)) throw new Error('年度快照與素材引用不一致。');
        if (used.size!==byHash.size) throw new Error('固定素材圖檔缺少集合引用，已停止備份。');
        annualData.fixedAssetsSemantics=1;
        annualData.fixedAssets={schemaVersion:1,sets:outputSets,blobs:Object.fromEntries(byHash),years};
      }
      const hold=allMeta.find(row=>row.key===ANNUAL_HOLD_KEY);
      if (hold) {
        annualData.baselineHold=validateBaselineHold(hold);
        if (!clock || clock.highestYear < hold.year) throw new Error('年度基準保護資料不一致。');
      }
      // Verify our own output before exposing a download, including unknown fields.
      await Promise.all(annualData.stories.map(codec.decodeStory));
      const validatedArchives=await Promise.all(annualData.archives.map(codec.decodeArchive));
      for (const archive of validatedArchives) { normalizeStorySide('departure',archive.story.departure); normalizeStorySide('encounter',archive.story.encounter); }
      return { format: BACKUP_FORMAT, version: 6, exportedAt: new Date().toISOString(), type: 'full', database: DB, journeys: kept, visits: exportedVisits, certificates: allCertificates.filter(certificate => ids.has(certificate.journeyId)), pilgrimageStories, annualData };
    }
    return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), type: journeyId ? 'journey' : 'full', database: DB, journeys: kept, visits: exportedVisits, certificates: allCertificates.filter(certificate => ids.has(certificate.journeyId)), pilgrimageStories };
  }

  async function normalizeBackup(raw) {
    const v4Allowed = true;
    if (!isObject(raw) || raw.format !== BACKUP_FORMAT || ![1, 2, BACKUP_VERSION, ...(v4Allowed ? [4,5,6] : [])].includes(raw.version) || !Array.isArray(raw.journeys) || !Array.isArray(raw.visits)) throw new Error('備份格式不相容或內容損毀。');
    const journeyIds = new Set();
    const journeys = raw.journeys.map(journey => {
      if (!isObject(journey) || !text(journey.id, 120) || journeyIds.has(journey.id) || !Array.isArray(journey.templeSnapshot) || !Number.isInteger(journey.targetCount) || journey.targetCount < 0 || !text(journey.name, 80)) throw new Error('旅程資料格式不正確。');
      journeyIds.add(journey.id);
      return clone(journey);
    });
    const omittedPhotos = raw.annualData?.omittedTemplePhotosSemantics === 1;
    if (raw.visits.some(v=>Object.prototype.hasOwnProperty.call(v || {},'photosOmitted') && (!omittedPhotos || v.photosOmitted!==true)) || (omittedPhotos && (raw.version!==6 || raw.type!=='full' || raw.visits.some(v=>v.photosOmitted!==true || !Array.isArray(v.photos) || v.photos.length)))) throw new Error('宮廟照片省略標記或打卡資料不正確。');
    const visitKeys = new Set();
    const visits = [];
    for (const visit of raw.visits) {
      if (!isObject(visit) || !text(visit.journeyId, 120) || !journeyIds.has(visit.journeyId) || !text(visit.id, 120) || !text(visit.templeId || visit.id, 120) || (visit.photos && !Array.isArray(visit.photos))) throw new Error('打卡資料格式不正確。');
      const key = `${visit.journeyId}:${visit.id}`;
      if (visitKeys.has(key)) throw new Error('備份含有重複打卡資料。');
      visitKeys.add(key);
      const copy = clone(visit);
      if (omittedPhotos) delete copy.photosOmitted;
      copy.key = key;
      copy.templeId = copy.templeId || copy.id;
      copy.verified = Boolean(copy.verified);
      copy.photos = await Promise.all((visit.photos || []).map(dataUrlToBlob));
      visits.push(copy);
    }
    if (![4,5,6].includes(raw.version) && visits.some(row=>row.annualTimeUncertain === true || row.annualAssignedYear != null)) throw new Error('此備份缺少年度待釐清相容標記，已停止還原。');
    if (visits.some(row=>(row.annualTimeUncertain !== undefined && typeof row.annualTimeUncertain !== 'boolean') || row.annualAssignedYear != null && (!validStoryYear(row.annualAssignedYear) || row.annualTimeUncertain !== false))) throw new Error('年度確認資料不正確，已停止還原。');
    const certificates = (Array.isArray(raw.certificates) ? raw.certificates : []).map(certificate => {
      if (!isObject(certificate) || !text(certificate.journeyId, 120) || !journeyIds.has(certificate.journeyId) || (certificate.imageDataUrl && !imageData(certificate.imageDataUrl))) throw new Error('紀念證書資料格式不正確。');
      return clone(certificate);
    });
    const storyRows = raw.type === 'journey' || !Array.isArray(raw.pilgrimageStories) ? [] : raw.pilgrimageStories;
    if (storyRows.some(hasAssistantCrop) && (raw.version!==6 || raw.annualData?.assistantCropSemantics!==1)) throw new Error('備份缺少巡禮助手構圖相容標記。');
    if (raw.version !== 6 && storyRows.some(hasSmallCrop)) throw new Error('備份包含需要新版格式的照片構圖，已停止還原。');
    const storyKeys = new Set();
    let pilgrimageStories = await Promise.all(storyRows.map(async story => {
      const normalized = await normalizeBackupStory(story);
      if (storyKeys.has(normalized.key)) throw new Error('備份含有重複朝聖故事資料。');
      storyKeys.add(normalized.key);
      return normalized;
    }));
    let annualData = null;
    if ([4,5,6].includes(raw.version)) {
      const codec = window.mazuAnnualBackupCodec, annual = raw.annualData;
      if (raw.type !== 'full' || !codec || !isObject(annual) || annual.schemaVersion !== 1 || !Array.isArray(annual.stories) || !Array.isArray(annual.archives) || !Object.prototype.hasOwnProperty.call(annual, 'settings') || !Object.prototype.hasOwnProperty.call(annual, 'clock')) throw new Error('年度備份資料格式不正確。');
      if (Object.keys(annual).some(key => !['archives','clock','schemaVersion','settings','stories','markers','uncertainVisitSemantics','baselineHold','assistantCropSemantics','optionalAnnualPhotosSemantics','fixedAssetsSemantics','fixedAssets','omittedTemplePhotosSemantics','personalSettingsSemantics','personalSettings','homePhotoSemantics','homeStory','photoRecoverySemantics','photoRecovery','quarantinedPhotoSemantics','quarantinedPhotos','partialPhotoRescueSemantics','partialPhotoRescueOmissions'].includes(key)) || ((annual.homePhotoSemantics!==undefined || annual.homeStory!==undefined) && (raw.version!==6 || annual.homePhotoSemantics!==1 || !annual.homeStory)) || ((annual.personalSettingsSemantics!==undefined || annual.personalSettings!==undefined) && (raw.version!==6 || annual.personalSettingsSemantics!==1 || !annual.personalSettings)) || (annual.omittedTemplePhotosSemantics!==undefined && (raw.version!==6 || annual.omittedTemplePhotosSemantics!==1)) || (annual.markers !== undefined && !Array.isArray(annual.markers)) || (annual.uncertainVisitSemantics !== undefined && annual.uncertainVisitSemantics !== 1) || (annual.assistantCropSemantics!==undefined && (raw.version!==6 || annual.assistantCropSemantics!==1)) || (annual.optionalAnnualPhotosSemantics!==undefined && (raw.version!==6 || annual.optionalAnnualPhotosSemantics!==1)) || ((annual.fixedAssetsSemantics!==undefined || annual.fixedAssets!==undefined) && (raw.version!==6 || annual.fixedAssetsSemantics!==1 || !annual.fixedAssets))) throw new Error('年度備份包含無法還原的欄位。');
      if (annual.baselineHold && (!annual.clock || annual.clock.highestYear < validateBaselineHold(annual.baselineHold).year)) throw new Error('年度基準保護資料不一致。');
      if (visits.some(row=>row.annualTimeUncertain === true || row.annualAssignedYear != null) && annual.uncertainVisitSemantics !== 1) throw new Error('備份缺少年度待釐清相容標記。');
      let photoRecovery=[];if(annual.photoRecoverySemantics!==undefined||annual.photoRecovery!==undefined){if(raw.version!==6||annual.photoRecoverySemantics!==1||!Array.isArray(annual.photoRecovery)||!annual.photoRecovery.length||annual.photoRecovery.length>100)throw new Error('照片保護備份格式不正確。');photoRecovery=await Promise.all(annual.photoRecovery.map(async item=>{if(!isObject(item)||Object.keys(item).sort().join(',')!=='photoHash,previousHash,value')throw new Error('照片保護備份驗證資料不正確。');const row=await codec.decodeRecoveryValue(item.value);if(!isImageBlob(row?.photo)||!isImageBlob(row?.previous?.photo)||stable(await blobFingerprint(row.photo))!==stable(item.photoHash)||stable(await blobFingerprint(row.previous.photo))!==stable(item.previousHash))throw new Error('照片保護備份雜湊不一致。');await verifyRecoveryImage(row.photo);await verifyRecoveryImage(row.previous.photo);return row}));const ids=new Set();for(const row of photoRecovery){if(!isObject(row)||row.kind!=='home-photo-stage'||row.schemaVersion!==1||typeof row.key!=='string'||!row.key.startsWith('home-photo-stage:')||ids.has(row.key)||!validStorySide(row.side)||typeof row.previousRevision!=='string'||!isImageBlob(row.photo)||!isObject(row.previous)||!isImageBlob(row.previous.photo))throw new Error('照片保護備份資料不正確。');ids.add(row.key)}}
      let partialPhotoRescueOmissions=[];
      if(annual.partialPhotoRescueSemantics!==undefined||annual.partialPhotoRescueOmissions!==undefined){if(raw.version!==6||annual.partialPhotoRescueSemantics!==1||!Array.isArray(annual.partialPhotoRescueOmissions)||!annual.partialPhotoRescueOmissions.length||annual.partialPhotoRescueOmissions.length>100)throw new Error('部分救援紀錄格式不正確。');partialPhotoRescueOmissions=annual.partialPhotoRescueOmissions.map(item=>{if(!isObject(item)||Object.keys(item).sort().join(',')!=='key,path,reason,side'||typeof item.key!=='string'||!item.key.startsWith('home-photo-stage:')||!validStorySide(item.side)||typeof item.path!=='string'||item.path.length>500||item.reason!=='unreadable')throw new Error('部分救援缺漏資料不正確。');return {...item}})}
      let quarantinedPhotos=[];
      if(annual.quarantinedPhotoSemantics!==undefined||annual.quarantinedPhotos!==undefined){
        if(raw.version!==6||annual.quarantinedPhotoSemantics!==1||!Array.isArray(annual.quarantinedPhotos)||!annual.quarantinedPhotos.length||annual.quarantinedPhotos.length>100)throw new Error('隔離照片備份格式不正確。');
        quarantinedPhotos=await Promise.all(annual.quarantinedPhotos.map(async item=>{if(!isObject(item)||Object.keys(item).sort().join(',')!=='digest,value'||item.digest!==await jsonFingerprint(item.value))throw new Error('隔離資料雜湊不一致。');const row=await codec.decodeQuarantine(item.value);if(!isObject(row)||row.kind!=='home-photo-stage'||row.schemaVersion!==1||typeof row.key!=='string'||!row.key.startsWith('home-photo-stage:')||!validStorySide(row.side)||typeof row.previousRevision!=='string'||!(row.photo instanceof Blob)||!isObject(row.previous)||!(row.previous.photo instanceof Blob))throw new Error('隔離照片紀錄格式不正確。');return row}));
        const all=[...photoRecovery,...quarantinedPhotos],ids=new Set();for(const row of all){if(ids.has(row.key))throw new Error('備份包含重複照片保護紀錄。');ids.add(row.key)}
      }
      const stories = await Promise.all(annual.stories.map(codec.decodeStory));
      const archives = await Promise.all(annual.archives.map(codec.decodeArchive));
      for(const archive of archives) for(const visit of archive.visits) { if (Object.prototype.hasOwnProperty.call(visit,'photosOmitted') && (!omittedPhotos || visit.photosOmitted!==true)) throw new Error('年度快照照片省略標記不正確。'); if(omittedPhotos && (visit.photosOmitted!==true || !Array.isArray(visit.photos) || visit.photos.length)) throw new Error('年度快照照片省略資料不正確。'); if(omittedPhotos) delete visit.photosOmitted; }
      const homeStory=annual.homeStory ? validateHomeStory(await codec.decodeHome(annual.homeStory)) : null;
      if(homeStory && hasAssistantCrop(homeStory) && annual.assistantCropSemantics!==1) throw new Error('備份缺少巡禮助手構圖相容標記。');
      let fixedAssets=null;
      if (annual.fixedAssetsSemantics===1) {
        const assets=annual.fixedAssets, fixed=window.mazuFixedAssetCodec;
        if (!fixed || !isObject(assets) || Object.keys(assets).sort().join(',')!=='blobs,schemaVersion,sets,years' || assets.schemaVersion!==1 || !Array.isArray(assets.sets) || !Array.isArray(assets.years) || !isObject(assets.blobs)) throw new Error('固定素材備份格式不正確。');
        const sets=[], blobs=new Map(), versions=new Set(), used=new Set();
        for(const set of assets.sets){
          if(!isObject(set) || Object.keys(set).sort().join(',')!=='assetSetVersion,refs' || versions.has(set.assetSetVersion) || !isObject(set.refs)) throw new Error('固定素材集合不正確。');
          const selected=Object.create(null);
          for(const hash of Object.values(set.refs)){if(typeof hash!=='string' || !Object.prototype.hasOwnProperty.call(assets.blobs,hash))throw new Error('固定素材圖檔缺失。');selected[hash]=assets.blobs[hash];used.add(hash)}
          const decoded=await fixed.decode({schemaVersion:1,assetSetVersion:set.assetSetVersion,refs:set.refs,blobs:selected});
          versions.add(decoded.assetSetVersion);sets.push({key:`fixed-asset-set:${decoded.assetSetVersion}`,kind:'fixed-asset-set',schemaVersion:1,version:decoded.assetSetVersion,refs:decoded.refs});
          for(const [hash,blob] of Object.entries(decoded.blobs))if(!blobs.has(hash))blobs.set(hash,{key:`fixed-asset-blob:${hash}`,kind:'fixed-asset-blob',schemaVersion:1,hash,blob});
        }
        if(used.size!==Object.keys(assets.blobs).length)throw new Error('固定素材包含未引用的圖檔。');
        const years=[],seenYears=new Set();
        for(const ref of assets.years){if(!isObject(ref)||Object.keys(ref).sort().join(',')!=='version,year'||!validStoryYear(ref.year)||seenYears.has(ref.year)||!versions.has(ref.version)||!archives.some(a=>a.year===ref.year))throw new Error('年度素材引用不正確。');seenYears.add(ref.year);years.push({key:`annual-artwork:${ref.year}`,kind:'annual-artwork',schemaVersion:1,year:ref.year,version:ref.version})}
        for(const archive of archives)if(Object.prototype.hasOwnProperty.call(archive,'artworkVersion')&&!years.some(ref=>ref.year===archive.year&&ref.version===archive.artworkVersion))throw new Error('年度快照與素材引用不一致。');
        fixedAssets={sets,blobs:[...blobs.values()],years};
      } else if (archives.some(row=>Object.prototype.hasOwnProperty.call(row,'artworkVersion'))) throw new Error('備份缺少固定素材相容標記。');
      if (archives.some(row => ['departure','encounter'].some(side => row.story[side] === null || row.story[side].photo === null)) && (raw.version !== 6 || annual.optionalAnnualPhotosSemantics !== 1)) throw new Error('備份缺少年度照片選填相容標記。');
      if ([...stories,...archives].some(hasAssistantCrop) && (raw.version!==6 || annual.assistantCropSemantics!==1)) throw new Error('備份缺少巡禮助手構圖相容標記。');
      for (const archive of archives) { normalizeStorySide('departure',archive.story.departure); normalizeStorySide('encounter',archive.story.encounter); }
      if (raw.version !== 6 && [...stories,...archives].some(hasSmallCrop)) throw new Error('備份包含需要新版格式的照片構圖，已停止還原。');
      const markers = (annual.markers || []).map(validateAnnualMarker);
      const keys = new Set();
      for (const row of [...stories, ...archives, ...markers]) {
        if (keys.has(row.key)) throw new Error('年度備份包含重複資料。');
        keys.add(row.key);
      }
      const projection = new Map(pilgrimageStories.map(story => [story.key, story]));
      if (projection.size !== stories.length) throw new Error('年度紀錄與備份摘要不一致。');
      for (const story of stories) {
        const summary = projection.get(story.key);
        if (!summary || stable(await storyComparable(normalizeStory(story))) !== stable(await storyComparable(summary))) throw new Error('年度紀錄與備份摘要不一致。');
      }
      const policy = window.mazuAnnualArchivePolicy;
      if (!policy) throw new Error('年度規則尚未載入。');
      for (const archive of archives) {
        if (archive.visits.some(v => !Array.isArray(v.photos) || v.photos.some(photo => !(photo instanceof Blob) || !/^image\/(jpeg|png|webp)$/i.test(photo.type)))) throw new Error('年度快照打卡照片格式不正確。');
        const annualVisits = policy.annualVisits(archive.visits, archive.year);
        const actualIds = [...new Set(annualVisits.map(v => v.templeId || v.id))].sort();
        const savedIds = [...archive.formalTempleIds].sort();
        if (annualVisits.length !== archive.visits.length || stable(actualIds) !== stable(savedIds)) throw new Error('年度快照打卡資料不一致。');
      }
      const storiesByYear = new Map(stories.map(story => [story.year, story]));
      const archivesByYear = new Map(archives.map(archive => [archive.year, archive]));
      for (const marker of markers) {
        if (marker.kind === 'annual-deleted' && (storiesByYear.has(marker.year) || archivesByYear.has(marker.year))) throw new Error('備份年度刪除紀錄與資料不一致。');
        if (marker.kind === 'annual-recreated' && !storiesByYear.has(marker.year) && !markers.some(row => row.kind === 'annual-deleted' && row.year === marker.year)) throw new Error('備份年度重建紀錄缺少草稿。');
      }
      for (const [year, archive] of archivesByYear) assertAnnualBundle(year, storiesByYear.get(year), archive, '備份');
      for (const [year, story] of storiesByYear) {
        if (!archivesByYear.has(year)) assertAnnualBundle(year, story, null, '備份');
      }
      pilgrimageStories = stories;
      annualData = { archives, markers, fixedAssets, homeStory, photoRecovery, quarantinedPhotos, partialPhotoRescueOmissions, personalSettings:annual.personalSettings ? clone(validatePersonalRow(annual.personalSettings)) : null, omittedTemplePhotosSemantics: omittedPhotos ? 1 : undefined, settings: annual.settings == null ? null : codec.validateSettings(annual.settings), clock: annual.clock == null ? null : codec.validateClock(annual.clock), baselineHold:annual.baselineHold == null ? null : validateBaselineHold(annual.baselineHold) };
    }
    return { version: raw.version, type: raw.type === 'journey' ? 'journey' : 'full', exportedAt: text(raw.exportedAt, 80) ? raw.exportedAt : null, journeys, visits, certificates, pilgrimageStories, annualData };
  }

  async function jsonFingerprint(value){const bytes=new TextEncoder().encode(JSON.stringify(value));const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')}
  async function blobFingerprint(value) {
    const digest=await crypto.subtle.digest('SHA-256',await value.arrayBuffer());
    return { type:value.type, size:value.size, sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('') };
  }
  async function storyComparable(value, depth = 0) {
    if (value instanceof Blob) return { blob: await blobFingerprint(value) };
    if (Array.isArray(value)) { const out=[]; for(const item of value)out.push(await storyComparable(item,depth+1)); return out; }
    if (value && typeof value === 'object') {
      const out = {};
      for (const key of Object.keys(value).sort()) {
        if (depth === 0 && (key === 'revision' || key === 'systemBlank')) continue;
        out[key] = await storyComparable(value[key], depth + 1);
      }
      return out;
    }
    return value;
  }

  async function recordComparable(value) {
    if (value instanceof Blob) return { blob: await blobFingerprint(value) };
    if (Array.isArray(value)) { const out=[]; for(const item of value)out.push(await recordComparable(item)); return out; }
    if (value && typeof value === 'object') {
      const out = {};
      for (const key of Object.keys(value).sort()) out[key] = await recordComparable(value[key]);
      return out;
    }
    return value;
  }
  const sameStory = async (left, right) => stable(await storyComparable(left)) === stable(await storyComparable(right));
  const sameRecord = async (left, right) => stable(await recordComparable(left)) === stable(await recordComparable(right));

  async function unknownFieldsPreserved(local, incoming, known) {
    if (!local) return true;
    for (const key of Object.keys(local)) {
      if (known.includes(key)) continue;
      if (!incoming || !Object.prototype.hasOwnProperty.call(incoming, key) || !await sameRecord(local[key], incoming[key])) return false;
    }
    return true;
  }

  async function safeAnnualReplacement(localStory, incomingStory, localArchive, incomingArchive) {
    const storyKeys = ['key', 'kind', 'schemaVersion', 'year', 'createdAt', 'updatedAt', 'departure', 'encounter', 'systemBlank', 'revision', 'status', 'userUnsealed', 'stampTransform'];
    const archiveKeys = ['key', 'kind', 'schemaVersion', 'year', 'status', 'firstArchivedAt', 'lastArchivedAt', 'archiveMethod', 'story', 'stampTransform', 'visits', 'formalTempleIds', 'lifetimeAchievements', 'artworkVersion'];
    const sideKeys = ['photo', 'mood', 'reflection', 'transform', 'updatedAt', 'assistantTransform'];
    if (!await unknownFieldsPreserved(localStory, incomingStory, storyKeys) || !await unknownFieldsPreserved(localArchive, incomingArchive, archiveKeys)) return false;
    for (const side of ['departure', 'encounter']) {
      if (!await unknownFieldsPreserved(localStory?.[side], incomingStory?.[side], sideKeys) ||
          !await unknownFieldsPreserved(localArchive?.story?.[side], incomingArchive?.story?.[side], sideKeys)) return false;
      if (!await unknownFieldsPreserved(localStory?.[side]?.transform, incomingStory?.[side]?.transform, ['x', 'y', 'scale']) ||
          !await unknownFieldsPreserved(localArchive?.story?.[side]?.transform, incomingArchive?.story?.[side]?.transform, ['x', 'y', 'scale'])) return false;
    }
    if (!await unknownFieldsPreserved(localArchive?.story, incomingArchive?.story, ['departure', 'encounter']) ||
        !await unknownFieldsPreserved(localStory?.departure?.assistantTransform, incomingStory?.departure?.assistantTransform, ['x', 'y', 'scale']) ||
        !await unknownFieldsPreserved(localArchive?.story?.departure?.assistantTransform, incomingArchive?.story?.departure?.assistantTransform, ['x', 'y', 'scale']) ||
        !await unknownFieldsPreserved(localStory?.stampTransform, incomingStory?.stampTransform, ['x', 'y', 'scale']) ||
        !await unknownFieldsPreserved(localArchive?.stampTransform, incomingArchive?.stampTransform, ['x', 'y', 'scale'])) return false;
    const visitKeys = ['key', 'journeyId', 'templeId', 'id', 'photos', 'reflection', 'time', 'verified', 'deleted', 'migratedFrom','annualTimeUncertain','annualAssignedYear'];
    for (const visit of localArchive?.visits || []) {
      const matching = incomingArchive?.visits?.find(row => row.key === visit.key);
      if (!await unknownFieldsPreserved(visit, matching, visitKeys)) return false;
    }
    for (const achievement of localArchive?.lifetimeAchievements || []) {
      const matching = incomingArchive?.lifetimeAchievements?.find(row => row.id === achievement.id);
      if (!await unknownFieldsPreserved(achievement, matching, ['id', 'current', 'unlocked'])) return false;
    }
    return true;
  }

  function assertAnnualBundle(year, story, archive, source) {
    if (!archive) {
      if (story?.userUnsealed === true) throw new Error(`${source}${year} 年解除封存標記缺少對應快照，已拒絕還原。`);
      return;
    }
    if (!story) throw new Error(`${source}${year} 年快照缺少對應年度紀錄，已拒絕還原。`);
    const markedUnsealed = story.userUnsealed === true;
    if ((archive.status === 'unsealed') !== markedUnsealed) {
      throw new Error(`${source}${year} 年封存狀態與解除封存標記不一致，已拒絕還原。`);
    }
  }

  function annualGlobalDecision(incoming, existing, label) {
    if (!incoming) return { status: 'absent' };
    if (!existing) return { status: 'add', key: incoming.key };
    if (stable(existing) === stable(incoming)) return { status: 'duplicate', key: incoming.key };
    // The product has no teacher-approved merge or replacement semantics for
    // these global controls. Keeping one silently could make the restored
    // archive chronology misleading, so reject the whole restore instead.
    throw new Error(`本機${label}與備份不同，尚無安全合併規則，已取消還原。`);
  }

  async function annualRestoreDecisions(data, storyByKey, metaByKey) {
    const storiesByYear = new Map(data.pilgrimageStories.map(story => [story.year, story]));
    const archivesByYear = new Map(data.annualData.archives.map(archive => [archive.year, archive]));
    for (const [year, archive] of archivesByYear) assertAnnualBundle(year, storiesByYear.get(year), archive, '備份');
    for (const [year, story] of storiesByYear) {
      if (!archivesByYear.has(year)) assertAnnualBundle(year, story, null, '備份');
    }

    const years = [...new Set([...storiesByYear.keys(), ...archivesByYear.keys()])].sort((a, b) => a - b);
    const decisions = [];
    for (const year of years) {
      const story = storiesByYear.get(year);
      const archive = archivesByYear.get(year) || null;
      const key = storyKey(year);
      const archiveKey = annualArchiveKey(year);
      const existingStory = storyByKey.get(key) || null;
      const existingArchive = metaByKey.get(archiveKey) || null;
      const deleted = metaByKey.get(`annual-deleted:${year}`) || null;
      const recreated = metaByKey.get(`annual-recreated:${year}`) || null;
      const existingArtwork = metaByKey.get(`annual-artwork:${year}`) || null;
      const incomingArtwork = data.annualData.fixedAssets?.years.find(ref=>ref.year===year) || null;
      if (deleted) validateAnnualMarker(deleted);
      if (recreated) validateAnnualMarker(recreated);
      if (existingArchive || existingStory?.userUnsealed === true) assertAnnualBundle(year, existingStory, existingArchive, '本機');
      if (!archive && existingArchive) throw new Error(`備份${year} 年缺少既有快照，無法安全混合年度資料，已取消還原。`);

      let status;
      if (deleted) status = 'conflict';
      else if (!existingStory && !existingArchive) status = 'add';
      else if (systemBlankStory(existingStory) && !existingArchive && !recreated) status = 'blank';
      else {
        const storyMatches = Boolean(existingStory) && await sameStory(existingStory, story);
        const archiveMatches = archive ? Boolean(existingArchive) && await sameRecord(existingArchive, archive) : !existingArchive;
        const artworkMatches=stable(existingArtwork)===stable(incomingArtwork);
        status = storyMatches && archiveMatches && artworkMatches ? 'duplicate' : 'conflict';
      }
      decisions.push({
        year, status, storyKey: key, archiveKey: archive ? archiveKey : null,
        hasArchive: Boolean(archive), storyExists: Boolean(existingStory), archiveExists: Boolean(existingArchive), deleted: Boolean(deleted), recreated: Boolean(recreated),
        photoProtected: Boolean(data.annualData.omittedTemplePhotosSemantics===1 && existingArchive?.visits?.some(v=>Array.isArray(v.photos) && v.photos.length)),
        replaceSafe: status !== 'conflict' || (!(data.annualData.omittedTemplePhotosSemantics===1 && existingArchive?.visits?.some(v=>Array.isArray(v.photos) && v.photos.length)) && (!existingArtwork || incomingArtwork) && await safeAnnualReplacement(existingStory, story, existingArchive, archive))
      });
    }
    return {
      decisions,
      settings: annualGlobalDecision(data.annualData.settings, metaByKey.get(ANNUAL_SETTINGS_KEY), '年度設定'),
      clock: annualGlobalDecision(data.annualData.clock, metaByKey.get(ANNUAL_CLOCK_KEY), '年度高水位'),
      hold: annualGlobalDecision(data.annualData.baselineHold, metaByKey.get(ANNUAL_HOLD_KEY), '年度基準保護')
    };
  }

  async function validateLocalAssets(rows) {
    const candidates=rows.filter(row=>typeof row?.key==='string'&&/^(annual-artwork:|fixed-asset-set:|fixed-asset-blob:)/.test(row.key));
    if (!candidates.length) {
      if(rows.some(row=>row?.kind==='annual-archive'&&Object.prototype.hasOwnProperty.call(row,'artworkVersion')))throw new Error('本機年度素材引用缺失。');
      return;
    }
    const fixed=window.mazuFixedAssetCodec,sets=candidates.filter(row=>row.key.startsWith('fixed-asset-set:')),blobs=candidates.filter(row=>row.key.startsWith('fixed-asset-blob:')),refs=candidates.filter(row=>row.key.startsWith('annual-artwork:'));
    if(!fixed || sets.length+blobs.length+refs.length!==candidates.length)throw new Error('本機年度素材無法辨識。');
    const byKey=new Map(rows.map(row=>[row.key,row])),used=new Set();
    for(const set of sets){
      if(Object.keys(set).sort().join(',')!=='key,kind,refs,schemaVersion,version'||set.kind!=='fixed-asset-set'||set.schemaVersion!==1||set.key!==`fixed-asset-set:${set.version}`||!isObject(set.refs))throw new Error('本機素材集合不正確。');
      const encoded=Object.create(null);
      for(const hash of Object.values(set.refs)){const blob=byKey.get(`fixed-asset-blob:${hash}`);if(!blob||Object.keys(blob).sort().join(',')!=='blob,hash,key,kind,schemaVersion'||blob.kind!=='fixed-asset-blob'||blob.schemaVersion!==1||blob.hash!==hash||!(blob.blob instanceof Blob))throw new Error('本機素材圖檔缺失。');encoded[hash]=await blobToDataUrl(blob.blob);used.add(hash)}
      await fixed.decode({schemaVersion:1,assetSetVersion:set.version,refs:set.refs,blobs:encoded});
    }
    if(used.size!==blobs.length)throw new Error('本機素材包含無法辨識的圖檔。');
    for(const ref of refs){const archive=byKey.get(annualArchiveKey(ref.year));if(Object.keys(ref).sort().join(',')!=='key,kind,schemaVersion,version,year'||ref.kind!=='annual-artwork'||ref.schemaVersion!==1||!validStoryYear(ref.year)||ref.key!==`annual-artwork:${ref.year}`||!archive||!byKey.has(`fixed-asset-set:${ref.version}`)||(Object.prototype.hasOwnProperty.call(archive,'artworkVersion')&&archive.artworkVersion!==ref.version))throw new Error('本機年度素材引用不一致。')}
    for(const row of rows)if(row?.kind==='annual-archive'&&Object.prototype.hasOwnProperty.call(row,'artworkVersion')&&!refs.some(ref=>ref.year===row.year&&ref.version===row.artworkVersion))throw new Error('本機年度素材引用缺失。');
  }

  async function inspectBackup(raw) {
    const backupData = await normalizeBackup(raw);
    const initialMeta=await tx(['journeyMeta'],'readonly',t=>getAll(t.objectStore('journeyMeta')));
    assertNoPhotoStage(initialMeta);
    await ensurePersonalSettings();
    const hasLocalAssets=initialMeta.some(row=>typeof row?.key==='string'&&/^(annual-artwork:|fixed-asset-set:|fixed-asset-blob:)/.test(row.key)||row?.kind==='annual-archive'&&Object.prototype.hasOwnProperty.call(row,'artworkVersion'));
    if(hasLocalAssets)await validateLocalAssets(initialMeta);
    // Existing story rows receive an opaque revision before previewing.  This
    // does not change their personal content, and lets legacy imports retain
    // their existing optimistic-concurrency protection.
    await readStoryRowsWithRevisions();
    const [journeyRows, existingVisits, existingCerts, metaRows] = await tx(
      ['journeys', 'journeyVisits', 'journeyCertificates', 'journeyMeta'], 'readonly',
      t => Promise.all(['journeys', 'journeyVisits', 'journeyCertificates', 'journeyMeta'].map(name => getAll(t.objectStore(name))))
    );
    assertNoPhotoStage(metaRows);
    if (stable(await recordComparable(initialMeta.filter(annualMetaRow)))!==stable(await recordComparable(metaRows.filter(annualMetaRow))) && (hasLocalAssets || metaRows.some(row=>typeof row?.key==='string'&&/^(annual-artwork:|fixed-asset-set:|fixed-asset-blob:)/.test(row.key)))) throw new Error('本機年度素材已變更，請重新檢查。');
    const localMarkers = metaRows.filter(row => typeof row?.key === 'string' && (row.key.startsWith('annual-deleted:') || row.key.startsWith('annual-recreated:'))).map(validateAnnualMarker);
    const existingJourneys = [...journeyRows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const existingStories = metaRows.filter(row => row?.kind === STORY_KIND && typeof row.key === 'string' && row.key.startsWith(STORY_PREFIX));
    const byId = new Map(existingJourneys.map(journey => [journey.id, journey]));
    const visitByKey = new Map(existingVisits.map(visit => [visit.key, visit]));
    const certById = new Map(existingCerts.map(certificate => [certificate.journeyId, certificate]));
    const storyByKey = new Map(existingStories.map(story => [story.key, story]));
    const metaByKey = new Map(metaRows.map(row => [row.key, row]));
    for(const row of [...(backupData.annualData?.fixedAssets?.sets||[]),...(backupData.annualData?.fixedAssets?.blobs||[])]) { const local=metaByKey.get(row.key); if(local && !(await sameRecord(local,row))) throw new Error('本機相同素材識別內容不一致，已停止還原。'); }
    let duplicates = 0, conflicts = 0, addedJourneys = 0, addedVisits = 0, addedCertificates = 0, addedStories = 0;
    const importJourneyIds = new Set();
    for (const journey of backupData.journeys) {
      const existing = byId.get(journey.id);
      if (existing) { if (stable(existing) === stable(journey)) duplicates++; else conflicts++; }
      else { addedJourneys++; importJourneyIds.add(journey.id); }
    }
    const visitImportJourneyIds = new Set(importJourneyIds);
    if (backupData.annualData?.omittedTemplePhotosSemantics === 1) for (const journey of backupData.journeys) { const existing=byId.get(journey.id); if(existing && stable(existing)===stable(journey)) visitImportJourneyIds.add(journey.id); }
    for (const visit of backupData.visits) {
      if (!visitImportJourneyIds.has(visit.journeyId)) continue;
      const existing = visitByKey.get(visit.key);
      if (existing) { if (stable(existing) === stable(visit)) duplicates++; else conflicts++; } else addedVisits++;
    }
    for (const certificate of backupData.certificates) {
      if (!importJourneyIds.has(certificate.journeyId)) continue;
      const existing = certById.get(certificate.journeyId);
      if (existing) { if (stable(existing) === stable(certificate)) duplicates++; else conflicts++; } else addedCertificates++;
    }
    const storyDecisions = [];
    let annualDecisions = [], annualSettingsDecision = null, annualClockDecision = null, annualHoldDecision = null, addedArchives = 0;
    const markerAdditions = [];
    if ([4,5,6].includes(backupData.version)) {
      const incomingHome=backupData.annualData.homeStory,localHome=metaByKey.get(HOME_STORY_KEY);
      if(localHome)validateHomeStory(localHome);
      if(incomingHome && localHome && !await sameRecord(incomingHome,localHome))throw new Error('本機首頁照片與備份不同，已保留本機並停止還原。');
      const incomingPersonal=backupData.annualData.personalSettings, localPersonal=metaByKey.get(PERSONAL_KEY);
      if(localPersonal)validatePersonalRow(localPersonal);
      if(incomingPersonal && localPersonal && stable(incomingPersonal)!==stable(localPersonal)) throw new Error('本機個人設定與備份不同，已保留本機並停止還原。');
      const annual = await annualRestoreDecisions(backupData, storyByKey, metaByKey);
      annualDecisions = annual.decisions;
      annualSettingsDecision = annual.settings;
      annualClockDecision = annual.clock;
      annualHoldDecision = annual.hold;
      for (const marker of backupData.annualData.markers) {
        const local = metaByKey.get(marker.key);
        const opposing = metaByKey.get(`${marker.kind === 'annual-deleted' ? 'annual-recreated' : 'annual-deleted'}:${marker.year}`);
        if (local && stable(local) !== stable(marker)) throw new Error(`本機 ${marker.year} 年刪除紀錄與備份不同，已停止還原。`);
        if (opposing && !backupData.annualData.markers.some(row => row.key === opposing.key && stable(row) === stable(opposing))) throw new Error(`本機 ${marker.year} 年刪除狀態與備份不同，已停止還原。`);
        if (!local) {
          const existingStory = storyByKey.get(storyKey(marker.year));
          const existingArchive = metaByKey.get(annualArchiveKey(marker.year));
          if (marker.kind === 'annual-deleted' && (existingArchive || (existingStory && !systemBlankStory(existingStory)))) throw new Error(`本機 ${marker.year} 年已有資料，不能自動套用刪除紀錄。`);
          markerAdditions.push({ row:marker, clearBlank: marker.kind === 'annual-deleted' && Boolean(existingStory) });
        }
      }
      for (const decision of annualDecisions) {
        if (decision.status === 'conflict') conflicts++;
        else if (decision.status === 'duplicate') duplicates++;
        else {
          if (!decision.storyExists || decision.status === 'blank') addedStories++;
          if (decision.hasArchive && !decision.archiveExists) addedArchives++;
        }
      }
      for (const decision of [annualSettingsDecision, annualClockDecision, annualHoldDecision]) {
        if (decision.status === 'duplicate') duplicates++;
      }
    } else {
      for (const story of backupData.pilgrimageStories) {
        const existing = storyByKey.get(story.key);
        let status = 'add';
        const deleted = metaByKey.get(`annual-deleted:${story.year}`);
        const recreated = metaByKey.get(`annual-recreated:${story.year}`);
        if (deleted || recreated) {
          status = 'conflict';
        } else if (metaByKey.has(annualArchiveKey(story.year)) || existing?.userUnsealed === true) {
          // An older format cannot represent the related annual snapshot or
          // unseal marker. Never replace that linked draft with its projection.
          status = 'protected';
        } else if (existing) {
          if (systemBlankStory(existing)) status = 'blank';
          else if (await sameStory(existing, story)) status = 'duplicate';
          else status = 'conflict';
        }
        if (status === 'conflict' || status === 'protected') conflicts++;
        else if (status === 'duplicate') duplicates++;
        else addedStories++;
        storyDecisions.push({ key: story.key, year: story.year, status, revision: existing?.revision || null, deleted: Boolean(deleted), recreated: Boolean(recreated), markerBaseline: stable(deleted || null), recreatedBaseline: stable(recreated || null), replaceSafe: status !== 'conflict' || (!existing?.stampTransform && await safeAnnualReplacement(existing, story, null, null)) });
      }
    }
    const localHasRecords = existingVisits.some(valid) || existingCerts.length > 0;
    const onlyBlankActive = existingJourneys.length === 1 && existingJourneys[0].status === 'active' && !localHasRecords;
    const storyPhotoCount = backupData.pilgrimageStories.reduce((count, story) => count + Number(Boolean(story.departure?.photo)) + Number(Boolean(story.encounter?.photo)), 0);
    return {
      backup: backupData, storyDecisions, annualDecisions, annualSettingsDecision, annualClockDecision, annualHoldDecision, markerAdditions,
      existingJourneyCount: existingJourneys.length,
      v4Baseline: [4,5,6].includes(backupData.version) ? [journeyRows, existingVisits, existingCerts, metaRows.filter(annualMetaRow)] : null,
      v4ActiveJourneyId: [4,5,6].includes(backupData.version) ? existingJourneys.find(journey => journey.status === 'active')?.id || null : null,
      duplicates, conflicts, addedJourneys, addedVisits, addedCertificates, addedStories, addedArchives,
      photoCount: backupData.visits.reduce((count, visit) => count + (Array.isArray(visit.photos) ? visit.photos.length : 0), 0),
      storyPhotoCount, allowRestoreActive: onlyBlankActive && backupData.journeys.some(journey => journey.status === 'active')
    };
  }

  async function importBackup(preview, options = {}) {
    if (!preview?.backup) throw new Error('請先驗證備份檔。');
    const data = preview.backup;
    if(data.annualData?.partialPhotoRescueOmissions?.length && options.acceptPartialRescue!==true)throw new Error('此為部分救援備份，必須先明確確認缺少照片副本。');
    const annualTest = [4,5,6].includes(data.version);
    if (annualTest && !(true)) throw new Error('年度測試備份還原尚未開放。');
    const currentJourneys = await list();
    const existingIds = new Set(currentJourneys.map(journey => journey.id));
    const currentActive = currentJourneys.find(journey => journey.status === 'active');
    const additions = data.journeys.filter(journey => !existingIds.has(journey.id)).map(journey => {
      const row = clone(journey);
      if (row.status === 'active' && (!options.restoreActive || !preview.allowRestoreActive)) { row.status = 'archived'; row.archivedAt = row.archivedAt || new Date().toISOString(); }
      return row;
    });
    const ids = new Set(additions.map(journey => journey.id));
    const visitJourneyIds=new Set(ids);
    if(data.annualData?.omittedTemplePhotosSemantics===1) for(const journey of data.journeys) { const existing=currentJourneys.find(row=>row.id===journey.id); if(existing && stable(existing)===stable(journey)) visitJourneyIds.add(journey.id); }
    const baselineVisitKeys=new Set((preview.v4Baseline?.[1]||[]).map(visit=>visit.key));
    const visitRows = data.visits.filter(visit => visitJourneyIds.has(visit.journeyId) && !baselineVisitKeys.has(visit.key));
    const certRows = data.certificates.filter(certificate => ids.has(certificate.journeyId));
    const decisions = new Map((preview.storyDecisions || []).map(item => [item.key, item]));
    const approved = new Set(Array.isArray(options.replaceStoryKeys) ? options.replaceStoryKeys : []);
    if ([...approved].some(key => decisions.get(key)?.status !== 'conflict' || !decisions.get(key)?.replaceSafe)) throw new Error('故事取代可能遺失未知欄位，已停止還原。');
    const annualDecisions = new Map((preview.annualDecisions || []).map(item => [item.year, item]));
    const approvedAnnualYears = new Set(Array.isArray(options.replaceAnnualYears) ? options.replaceAnnualYears : []);
    if (annualTest && [...approvedAnnualYears].some(year => annualDecisions.get(year)?.status !== 'conflict' || !annualDecisions.get(year)?.replaceSafe)) throw new Error('年度取代可能遺失未知欄位，已停止還原。');
    const storyRows = data.type === 'full' ? data.pilgrimageStories : [];
    const annualStories = new Map(data.pilgrimageStories.map(story => [story.year, story]));
    const annualArchives = new Map((data.annualData?.archives || []).map(archive => [archive.year, archive]));
    let importedStories = 0, importedArchives = 0;
    await tx(['journeys', 'journeyVisits', 'journeyCertificates', 'journeyMeta'], 'readwrite', t => {
      const journeysStore = t.objectStore('journeys');
      const visitsStore = t.objectStore('journeyVisits');
      const certStore = t.objectStore('journeyCertificates');
      const metaStore = t.objectStore('journeyMeta');
      const clockRead = metaStore.get(ANNUAL_CLOCK_KEY);
      const legacyRead = metaStore.get(PERSONAL_LEGACY_KEY);
      let currentMetaForWrite=[];
      let writesStarted = false;
      const write = () => {
        if (writesStarted) return;
        const legacyBaseline=legacyRead.result;
        if(!legacyBaseline || legacyBaseline.schemaVersion!==1) throw new Error('個人設定遷移紀錄不正確。');
        const now = new Date();
        const currentYear = window.mazuAnnualArchivePolicy?.taiwanYear(now);
        if (clockRead.result && (!validStoryYear(clockRead.result.highestYear) || !currentYear || currentYear !== clockRead.result.highestYear)) throw new Error('裝置年度尚待確認，暫停還原。');
        if (annualTest && data.annualData.clock && currentYear && data.annualData.clock.highestYear > currentYear) throw new Error('備份高水位超過裝置年度，暫停還原。');
        writesStarted = true;
        if (options.restoreActive && preview.allowRestoreActive && currentActive) {
          journeysStore.put({ ...currentActive, status: 'archived', archivedAt: new Date().toISOString() });
        }
        additions.forEach(journey => journeysStore.add(journey));
        visitRows.forEach(visit => visitsStore.add(visit));
        certRows.forEach(certificate => certStore.add(certificate));
        if (annualTest) {
          const localKeys=new Set(currentMetaForWrite.map(row=>row.key));
          for(const row of [...(data.annualData.photoRecovery||[]),...(data.annualData.quarantinedPhotos||[])] ){if(localKeys.has(row.key))throw new Error('照片保護資料已存在，停止還原。');metaStore.add(row)}
          const fixed=data.annualData.fixedAssets;
          if(fixed) {
            const selectedYears=new Set([...annualDecisions.values()].filter(d=>d.hasArchive&&(d.status==='add'||d.status==='blank'||d.status==='conflict'&&approvedAnnualYears.has(d.year))).map(d=>d.year));
            const versions=new Set(fixed.years.filter(ref=>selectedYears.has(ref.year)).map(ref=>ref.version));
            const selectedSets=fixed.sets.filter(row=>versions.has(row.version));
            const hashes=new Set(selectedSets.flatMap(row=>Object.values(row.refs)));
            for(const row of [...selectedSets,...fixed.blobs.filter(row=>hashes.has(row.hash))])if(!localKeys.has(row.key))metaStore.add(row);
          }
          for (const decision of annualDecisions.values()) {
            const story = annualStories.get(decision.year);
            const archive = annualArchives.get(decision.year) || null;
            if (!story || Boolean(archive) !== decision.hasArchive) throw new Error('年度還原預覽與備份內容不一致。');
            const replace = decision.status === 'conflict' && approvedAnnualYears.has(decision.year);
            const restoreBlank = decision.status === 'blank';
            const addStory = decision.status === 'add' && !decision.storyExists;
            if (replace || restoreBlank || addStory) {
              // Use the decoded raw row so fields this candidate does not own
              // survive an explicit full-year replacement intact.
              metaStore.put({ ...story, revision: newRevision() });
              if (replace && decision.deleted) metaStore.delete(`annual-deleted:${decision.year}`);
              importedStories++;
            }
            const addArchive = decision.hasArchive && decision.status === 'add' && !decision.archiveExists;
            if (archive && (replace || restoreBlank || addArchive)) {
              if (decision.archiveExists) metaStore.put(archive);
              else metaStore.add(archive);
              const artwork=fixed?.years.find(row=>row.year===decision.year);
              if(artwork) { if(localKeys.has(artwork.key)) metaStore.put(artwork); else metaStore.add(artwork); }
              importedArchives++;
            }
          }
          for (const item of preview.markerAdditions || []) {
            if (item.clearBlank) metaStore.delete(storyKey(item.row.year));
            metaStore.add(item.row);
          }
          if (data.annualData.homeStory && !localKeys.has(HOME_STORY_KEY)) metaStore.add(data.annualData.homeStory);
          if (data.annualData.personalSettings && !localKeys.has(PERSONAL_KEY)) metaStore.add(data.annualData.personalSettings);
          if (preview.annualSettingsDecision?.status === 'add') metaStore.add(data.annualData.settings);
          if (preview.annualClockDecision?.status === 'add') metaStore.add(data.annualData.clock);
          if (preview.annualHoldDecision?.status === 'add') metaStore.add(data.annualData.baselineHold);
          return;
        }
        storyRows.forEach(story => {
          const decision = decisions.get(story.key);
          if (!decision || decision.status === 'protected' || decision.status === 'duplicate' || (decision.status === 'conflict' && !approved.has(story.key))) return;
          const read = metaStore.get(story.key);
          const archiveRead = metaStore.get(annualArchiveKey(story.year));
          const deletedRead = metaStore.get(`annual-deleted:${story.year}`);
          const recreatedRead = metaStore.get(`annual-recreated:${story.year}`);
          let remainingReads = 4;
          const checkStory = () => {
            if (--remainingReads) return;
            const current = read.result;
            if (archiveRead.result || stable(deletedRead.result || null) !== decision.markerBaseline || stable(recreatedRead.result || null) !== decision.recreatedBaseline || current?.userUnsealed === true) { t.abort(); return; }
            // Recheck inside this transaction. A newly created system blank is
            // safe; any changed personal record aborts the entire import.
            const safe = (decision.status === 'add' && (!current || systemBlankStory(current))) ||
              (decision.status === 'blank' && systemBlankStory(current) && current.revision === decision.revision) ||
              (decision.status === 'conflict' && approved.has(story.key) && (current?.revision || null) === decision.revision);
            if (!safe) { t.abort(); return; }
            metaStore.put({ ...story, revision: newRevision() });
            if (decision.deleted) metaStore.delete(`annual-deleted:${story.year}`);
            importedStories++;
          };
          read.onsuccess = checkStory;
          archiveRead.onsuccess = checkStory;
          deletedRead.onsuccess = checkStory;
          recreatedRead.onsuccess = checkStory;
        });
      };
      if (!annualTest) { const stageRead=metaStore.getAll();let remaining=3;const ready=()=>{if(--remaining)return;try { assertNoPhotoStage(stageRead.result);write(); } catch(error) { transactionErrors.set(t,error);t.abort(); }};clockRead.onsuccess=ready;legacyRead.onsuccess=ready;stageRead.onsuccess=ready;return; }

      // Read all affected stores before queuing any write.  The transaction
      // lock makes this an atomic confirmation-time recheck: another tab that
      // changed data after preview either appears below and aborts this import,
      // or waits until this complete transaction has finished.
      const journeysRead = journeysStore.getAll();
      const visitsRead = visitsStore.getAll();
      const certsRead = certStore.getAll();
      const metaRead = metaStore.getAll();
      let remaining = 4;
      const recheck = () => {
        if (--remaining) return;
        try {
          assertNoPhotoStage(metaRead.result);
          if (!Array.isArray(preview.v4Baseline)) { t.abort(); return; }
          const current = [journeysRead.result, visitsRead.result, certsRead.result, metaRead.result.filter(annualMetaRow)];
          currentMetaForWrite=metaRead.result;
          // Blob size/type alone cannot detect a same-size photo replacement.
          // Keep the IDB transaction alive while comparing exact Blob bytes;
          // only its request callback may queue the final writes.
          let finished = false, unchanged = false;
          Promise.all([recordComparable(current), recordComparable(preview.v4Baseline)])
            .then(([now, baseline]) => { unchanged = stable(now) === stable(baseline); finished = true; })
            .catch(() => { finished = true; });
          const keepAlive = () => {
            const request = metaStore.get('__mazu_restore_keepalive__');
            request.onsuccess = () => {
              if (!finished) { keepAlive(); return; }
              if (!unchanged) { t.abort(); return; }
              try { write(); } catch { t.abort(); }
            };
          };
          keepAlive();
        } catch(error) { transactionErrors.set(t,error);t.abort(); }
      };
      [journeysRead, visitsRead, certsRead, metaRead].forEach(read => { read.onsuccess = recheck; });
    });
    if (data.annualData?.homeStory) window.dispatchEvent(new CustomEvent('mazu-home-story-changed'));
    if (data.annualData?.personalSettings) personalNotify();
    if (importedStories) window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail: { restored: true } }));
    return { journeys: additions.length, visits: visitRows.length, certificates: certRows.length, stories: importedStories, archives: importedArchives, conflicts: preview.conflicts, duplicates: preview.duplicates };
  }

  window.mazuJourneys = {
    open, initialize, list, active, visits, saveVisit, removeVisit, archiveAndCreate, deleteArchivedJourney,
    backup, inspectBackup, importBackup, inspectPhotoProtection, saveCertificate, buildJourney, getPersonalSettings, setPersonalSetting, getHomeStory, saveHomeStorySide, deleteHomeStorySide,
    taiwanYear, getPilgrimageStory, ensurePilgrimageStory, listPilgrimageStories, savePilgrimageStorySide, deletePilgrimageStorySide
  };
})();
