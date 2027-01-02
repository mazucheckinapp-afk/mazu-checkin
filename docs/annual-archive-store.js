(() => {
  'use strict';
  const PREFIX = 'annual-archive:';
  const STORY_PREFIX = 'pilgrimage-story:';
  const POLICY = () => {
    if (!window.mazuAnnualArchivePolicy) throw new Error('年度封存規則尚未載入。');
    return window.mazuAnnualArchivePolicy;
  };
  const validYear = year => Number.isInteger(year) && year >= 1900 && year <= 9999;
  const validImage = photo => photo instanceof Blob && /^image\/(jpeg|png|webp)$/i.test(photo.type) && photo.size > 0;
  // Phase 3A test harness only. Production cannot enable automatic writes until
  // snapshot backup and restoration are implemented and verified in Phase 3B.
  const testGate = true;
  const editingTestGate = () => true;
  const SETTING_KEY = 'annual-archive-settings';
  const CLOCK_KEY = 'annual-archive-clock';
  const BASELINE_HOLD_KEY = 'annual-baseline-hold';
  const deletionPreviews = new WeakMap();
  const rolloverPreviews = new WeakMap();
  const visitYearPreviews = new WeakMap();
  const archivePreviews = new WeakMap();
  const clockNow = () => new Date();
  const dayKey = value => new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(value);
  const unknown = (value, allowed) => Boolean(value && typeof value === 'object' && Object.keys(value).some(key => !allowed.includes(key)));
  function hasUnrecognizedSnapshotDetails(snapshot) {
    const sides = ['departure', 'encounter'];
    if (!snapshot?.story || unknown(snapshot.story, sides) || !Array.isArray(snapshot.visits) || !Array.isArray(snapshot.lifetimeAchievements)) return true;
    for (const side of sides) {
      const row = snapshot.story[side];
      if (row === null) continue;
      if (!row || typeof row !== 'object' || Array.isArray(row) || !Object.prototype.hasOwnProperty.call(row,'photo') || (row.photo !== null && !validImage(row.photo)) || unknown(row, ['photo', 'mood', 'reflection', 'transform', 'updatedAt', 'assistantTransform']) || unknown(row.transform, ['x', 'y', 'scale'])) return true;
      if (Object.prototype.hasOwnProperty.call(row,'assistantTransform') && (side!=='departure' || !validStampTransform(row.assistantTransform))) return true;
    }
    if (unknown(snapshot.stampTransform, ['x', 'y', 'scale'])) return true;
    if (snapshot.visits.some(row => !row || typeof row !== 'object' || Array.isArray(row) || !Array.isArray(row.photos) || row.photos.some(photo => !validImage(photo)) || unknown(row, ['key', 'journeyId', 'templeId', 'id', 'photos', 'reflection', 'time', 'verified', 'deleted', 'migratedFrom','annualTimeUncertain','annualAssignedYear']))) return true;
    return snapshot.lifetimeAchievements.some(row => unknown(row, ['id', 'current', 'unlocked']));
  }

  const validStampTransform = value => Boolean(value && typeof value === 'object' && !Array.isArray(value) &&
    !unknown(value, ['x', 'y', 'scale']) &&
    Number.isFinite(value.x) && value.x >= -80 && value.x <= 80 &&
    Number.isFinite(value.y) && value.y >= -80 && value.y <= 80 &&
    Number.isFinite(value.scale) && value.scale >= 0.01 && value.scale <= 4);

  async function validateOptionalPhotos(story) {
    for (const side of ['departure','encounter']) {
      const data = story?.[side];
      if (data === null) continue;
      if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.prototype.hasOwnProperty.call(data,'photo')) throw new Error('年度照片資料不完整。');
      if (data.photo === null) continue;
      if (!validImage(data.photo) || data.photo.size > 12 * 1024 * 1024) throw new Error('年度照片無效，未封存。');
      try {
        if (typeof createImageBitmap === 'function') { const image = await createImageBitmap(data.photo); if (!image.width || !image.height) throw new Error(); image.close(); }
        else await new Promise((resolve,reject) => { const url=URL.createObjectURL(data.photo), image=new Image(); image.onload=()=>{URL.revokeObjectURL(url);image.naturalWidth&&image.naturalHeight?resolve():reject()}; image.onerror=()=>{URL.revokeObjectURL(url);reject()};image.src=url; });
      } catch { throw new Error('年度照片無法解碼，未封存。'); }
    }
  }
  async function prepareArtwork(records, years) {
    const codec=window.mazuFixedAssetCodec;
    if (!codec) throw new Error('固定素材模組尚未載入，未封存。');
    const bundle=await codec.decode(await codec.encode());
    const rows=records.journeyMeta, byKey=new Map(rows.map(row=>[row.key,row]));
    const setKey=`fixed-asset-set:${bundle.assetSetVersion}`;
    const set={key:setKey,kind:'fixed-asset-set',schemaVersion:1,version:bundle.assetSetVersion,refs:bundle.refs};
    const blobs=Object.entries(bundle.blobs).map(([hash,blob])=>({key:`fixed-asset-blob:${hash}`,kind:'fixed-asset-blob',schemaVersion:1,hash,blob}));
    for (const expected of [set,...blobs]) {
      const existing=byKey.get(expected.key);
      if (existing && JSON.stringify(await deletionComparable(existing))!==JSON.stringify(await deletionComparable(expected))) throw new Error('固定素材資料不一致，未封存。');
    }
    for (const year of years) {
      const ref=byKey.get(`annual-artwork:${year}`), snapshot=byKey.get(PREFIX+year);
      if (ref && (!snapshot || ref.kind!=='annual-artwork' || ref.schemaVersion!==1 || ref.year!==year || typeof ref.version!=='string' || !/^sha256:[a-f0-9]{64}$/.test(ref.version) || unknown(ref,['key','kind','schemaVersion','year','version']))) throw new Error('年度素材引用不一致，未封存。');
      if (snapshot && Object.prototype.hasOwnProperty.call(snapshot,'artworkVersion') && (!ref || snapshot.artworkVersion!==ref.version)) throw new Error('年度快照與素材引用不一致，未封存。');
      if (ref) { const old=byKey.get(`fixed-asset-set:${ref.version}`); if (!old || old.kind!=='fixed-asset-set' || old.version!==ref.version || !old.refs || Object.values(old.refs).some(hash=>!byKey.has(`fixed-asset-blob:${hash}`))) throw new Error('舊年度素材不完整，未重新封存。'); }
    }
    return {set,blobs};
  }
  function writeArtwork(meta, rows, artwork, years) {
    const existing=new Set(rows.map(row=>row.key));
    for (const row of [artwork.set,...artwork.blobs]) if (!existing.has(row.key)) { meta.add(row); existing.add(row.key); }
    for (const year of years) meta.put({key:`annual-artwork:${year}`,kind:'annual-artwork',schemaVersion:1,year,version:artwork.set.version});
  }
  async function prepareArchive(year, options = {}) {
    await window.mazuJourneys.ensureStampMigration();
    if (!validYear(year)) throw new Error('年度不正確。');
    await window.mazuJourneys.getHomeStory();
    const database = await window.mazuJourneys.open(), names=['journeyMeta','journeyVisits','journeys'];
    const records = await new Promise((resolve,reject)=>{const t=database.transaction(names,'readonly'), reads=names.map(name=>t.objectStore(name).getAll());t.oncomplete=()=>resolve(Object.fromEntries(names.map((name,i)=>[name,reads[i].result])));t.onabort=()=>reject(t.error||new Error('年度資料讀取失敗。'));});
    const story=records.journeyMeta.find(row=>row.key===STORY_PREFIX+year);
    if (!story || story.kind!=='pilgrimage-story' || story.year!==year) throw new Error('找不到年度紀錄。');
    const home=records.journeyMeta.find(row=>row.key==='home-pilgrimage-story:v1');
    await validateOptionalPhotos(home && year===POLICY().taiwanYear(clockNow()) ? home : story);
    const artwork=await prepareArtwork(records,[year]);
    const expected=JSON.stringify(await deletionComparable(records));
    const preview={year};
    const now=clockNow();
    archivePreviews.set(preview,{year,artwork,expected,date:dayKey(now),wallTime:now.getTime(),monotonicTime:performance.now()});
    return preview;
  }

  // The editor reuses the existing annual encounter Blob. It never writes a
  // snapshot; a revision check rejects changes since the editor was opened.
  async function getStampDraft(year) {
    if (!editingTestGate() || !validYear(year)) throw new Error('年度紀念章尚未開放。');
    const database = await window.mazuJourneys.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('journeyMeta', 'readonly');
      const store = transaction.objectStore('journeyMeta');
      const story = store.get(STORY_PREFIX + year), archive = store.get(PREFIX + year), deleted = store.get(`annual-deleted:${year}`);
      let result, reason = '';
      transaction.oncomplete = () => reason ? reject(new Error(reason)) : resolve(result);
      transaction.onabort = () => reject(transaction.error || new Error('年度資料讀取失敗。'));
      deleted.onsuccess = () => {
        // Other requests are queued first and have completed at this point.
        const row = story.result, snapshot = archive.result;
        if (deleted.result !== undefined || !row || row.year !== year || row.kind !== 'pilgrimage-story' ||
            (row.status != null && row.status !== 'draft') ||
            !validImage(row.encounter?.photo) || typeof row.revision !== 'string' || !row.revision ||
            (snapshot && (snapshot.status !== 'unsealed' || row.userUnsealed !== true)) ||
            (!snapshot && row.userUnsealed === true) ||
            (row.stampTransform != null && !validStampTransform(row.stampTransform))) {
          reason = '年度照片或編輯狀態無法安全確認。'; return;
        }
        result = { year, revision:row.revision, photo:row.encounter.photo, transform:row.stampTransform || { x:0, y:0, scale:1 } };
      };
    });
  }
  async function saveStampTransform(year, transform, expectedRevision) {
    if (!editingTestGate() || !validYear(year) || !validStampTransform(transform) || typeof expectedRevision !== 'string' || !expectedRevision) throw new Error('年度構圖資料不正確。');
    const database = await window.mazuJourneys.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('journeyMeta', 'readwrite'), store = transaction.objectStore('journeyMeta');
      const story = store.get(STORY_PREFIX + year), archive = store.get(PREFIX + year), deleted = store.get(`annual-deleted:${year}`);
      let reason = '';
      deleted.onsuccess = () => {
        const row = story.result, snapshot = archive.result;
        if (deleted.result !== undefined || !row || row.year !== year || row.kind !== 'pilgrimage-story' || row.revision !== expectedRevision ||
            (row.status != null && row.status !== 'draft') ||
            !validImage(row.encounter?.photo) || (snapshot && (snapshot.status !== 'unsealed' || row.userUnsealed !== true)) ||
            (!snapshot && row.userUnsealed === true) || (row.stampTransform != null && !validStampTransform(row.stampTransform))) {
          reason = '年度資料已變更或無法安全編輯，原資料保持不變。'; transaction.abort(); return;
        }
        store.put({ ...row, stampTransform:{ x:transform.x, y:transform.y, scale:transform.scale }, updatedAt:new Date().toISOString(), revision:crypto.randomUUID() });
      };
      transaction.oncomplete = () => {
        window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail:{ year, annualChanged:true } }));
        resolve();
      };
      transaction.onabort = () => reject(transaction.error || new Error(reason || '構圖儲存失敗，原資料保持不變。'));
      transaction.onerror = () => {};
    });
  }
  async function getAssistantDraft(year) {
    if (!editingTestGate() || !validYear(year)) throw new Error('年度構圖尚未開放。');
    const db=await window.mazuJourneys.open();
    return new Promise((resolve,reject)=>{const t=db.transaction('journeyMeta','readonly'),s=t.objectStore('journeyMeta'),story=s.get(STORY_PREFIX+year),archive=s.get(PREFIX+year),deleted=s.get(`annual-deleted:${year}`),clock=s.get(CLOCK_KEY);let value,reason='';
      clock.onsuccess=()=>{const row=story.result,snapshot=archive.result;
        if(deleted.result!==undefined || !row || row.year!==year || row.kind!=='pilgrimage-story' || (row.status!=null && row.status!=='draft') || !validImage(row.departure?.photo) || typeof row.revision!=='string' || !row.revision || !clock.result || clock.result.highestYear!==year || POLICY().taiwanYear(clockNow())!==year || (snapshot && (snapshot.status!=='unsealed'||row.userUnsealed!==true)) || (!snapshot && row.userUnsealed===true) || (Object.prototype.hasOwnProperty.call(row.departure,'assistantTransform') && !validStampTransform(row.departure.assistantTransform))) { reason='年度資料尚未確認或已封存，請先確認年度並解除封存。';return; }
        value={year,revision:row.revision,photo:row.departure.photo,transform:row.departure.assistantTransform||{x:0,y:0,scale:1}};
      };t.oncomplete=()=>reason?reject(new Error(reason)):resolve(value);t.onabort=()=>reject(t.error||new Error('年度資料讀取失敗。'));
    });
  }
  async function saveAssistantTransform(year, transform, expectedRevision) {
    if(!editingTestGate()||!validYear(year)||!validStampTransform(transform)||typeof expectedRevision!=='string'||!expectedRevision)throw new Error('巡禮助手構圖不正確。');
    const db=await window.mazuJourneys.open();
    await new Promise((resolve,reject)=>{const t=db.transaction('journeyMeta','readwrite'),s=t.objectStore('journeyMeta'),story=s.get(STORY_PREFIX+year),archive=s.get(PREFIX+year),deleted=s.get(`annual-deleted:${year}`),clock=s.get(CLOCK_KEY);let reason='';
      clock.onsuccess=()=>{const row=story.result,snapshot=archive.result;if(deleted.result!==undefined||!row||row.year!==year||row.kind!=='pilgrimage-story'||row.revision!==expectedRevision||(row.status!=null&&row.status!=='draft')||!validImage(row.departure?.photo)||!clock.result||clock.result.highestYear!==year||POLICY().taiwanYear(clockNow())!==year||(snapshot&&(snapshot.status!=='unsealed'||row.userUnsealed!==true))||(!snapshot&&row.userUnsealed===true)||(Object.prototype.hasOwnProperty.call(row.departure,'assistantTransform')&&!validStampTransform(row.departure.assistantTransform))){reason='年度資料已變更或無法安全編輯，原資料保持不變。';t.abort();return} s.put({...row,departure:{...row.departure,assistantTransform:{...transform}},updatedAt:new Date().toISOString(),revision:crypto.randomUUID()})};
      t.oncomplete=resolve;t.onabort=()=>reject(t.error||new Error(reason||'構圖儲存失敗，原資料保持不變。'));t.onerror=()=>{};
    });window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed',{detail:{year,annualChanged:true}}));
  }

  // Both manual and automatic callers use the same transaction. The snapshot
  // and source story are read inside its lock, together with formal visits.
  async function archive(year, options = {}) {
    if (!validYear(year)) throw new Error('年度不正確。');
    if (!['manual', 'auto'].includes(options.method)) throw new Error('封存方式不正確。');
    if (options.method === 'auto' && !testGate) throw new Error('年度自動封存尚未啟用。');
    if (options.method === 'manual' && !editingTestGate()) throw new Error('年度封存尚未開放。');
    const policy = POLICY();
    const timestamp = options.now == null ? new Date() : new Date(options.now);
    const currentYear = policy.taiwanYear(timestamp);
    if (!currentYear || year > currentYear || (options.method === 'auto' && year >= currentYear)) throw new Error('時間或封存年度不正確。');
    const preview = options.preview || await prepareArchive(year, options);
    const approved = archivePreviews.get(preview);
    if (!approved || approved.year !== year) throw new Error('年度確認已失效，請重新確認。');
    archivePreviews.delete(preview);
    const database = await window.mazuJourneys.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(['journeyMeta', 'journeyVisits', 'journeys'], 'readwrite');
      const meta = transaction.objectStore('journeyMeta');
      const readStory = meta.get(STORY_PREFIX + year);
      const readArchive = meta.get(PREFIX + year);
      const readVisits = transaction.objectStore('journeyVisits').getAll();
      const readJourneys = transaction.objectStore('journeys').getAll();
      const readSettings = meta.get(SETTING_KEY);
      const readClock = meta.get(CLOCK_KEY);
      const readDeleted = meta.get(`annual-deleted:${year}`);
      const readHold = meta.get(BASELINE_HOLD_KEY);
      const allMeta = meta.getAll();
      let result;
      let reason = '';
      let remaining = 9;
      const ready = () => {
        if (--remaining) return;
        const records={journeyMeta:allMeta.result,journeyVisits:readVisits.result,journeys:readJourneys.result};
        let finished=false, identical=false;
        deletionComparable(records).then(value=>{identical=JSON.stringify(value)===approved.expected;finished=true}).catch(()=>{finished=true});
        const tick=()=>{const keep=meta.get('__archive_keepalive__');keep.onsuccess=()=>{if(!finished)return tick();const now=clockNow(),drift=Math.abs((now.getTime()-approved.wallTime)-(performance.now()-approved.monotonicTime));if(!identical||dayKey(now)!==approved.date||drift>5000){reason='年度或日期已變更，請重新確認。';transaction.abort();return;} commitSnapshot();}};
        tick();
      };
      const commitSnapshot = () => {
        try {
          const story = readStory.result;
          const existing = readArchive.result;
          if (options.method === 'auto' && policy.taiwanYear(clockNow()) !== currentYear) throw new Error('裝置年度已改變，未自動封存。');
          if (readDeleted.result !== undefined) throw new Error('年度紀念冊已刪除，禁止自動重建或封存。');
          if (readClock.result && !validYear(readClock.result.highestYear)) throw new Error('年度時鐘資料無效，已停止封存。');
          if (readClock.result && currentYear < readClock.result.highestYear) throw new Error('裝置年度回撥，已停止封存。');
          if (readClock.result && currentYear > readClock.result.highestYear) throw new Error('新年度尚待確認，已停止封存。');
          if (!readClock.result && testGate && currentYear > year) throw new Error('既有年度基準尚未確認，已停止封存。');
          if (options.method === 'auto' && readSettings.result?.enabled === false) { result = { status: 'disabled', year }; return; }
          if (options.method === 'auto' && readHold.result) { result = { status: 'pending-review', year }; return; }
          const resealing = Boolean(existing && existing.status === 'unsealed' && story?.userUnsealed === true && options.method === 'manual');
          if (resealing && !editingTestGate()) throw new Error('年度重新封存尚未開放。');
          if (existing && !resealing) { result = { status: 'already-archived', year }; return; }
          if (!story || story.year !== year || story.kind !== 'pilgrimage-story') throw new Error('找不到年度紀錄。');
          if (options.expectedRevision && story.revision !== options.expectedRevision) throw new Error('年度資料已變更，請重新確認。');
          if (story.status === 'archived') throw new Error('封存狀態不一致，請勿重複封存。');
          if (options.method === 'auto' && story.userUnsealed === true) { result = { status: 'user-unsealed', year }; return; }
          if (story.status != null && story.status !== 'draft') throw new Error('年度紀錄狀態無法確認。');
          const home=allMeta.result.find(row=>row.key==='home-pilgrimage-story:v1');
          const snapshotStory=home && year===currentYear ? home : story;
          for (const side of ['departure','encounter']) if (snapshotStory[side] !== null && (!snapshotStory[side] || !Object.prototype.hasOwnProperty.call(snapshotStory[side],'photo') || (snapshotStory[side].photo !== null && !validImage(snapshotStory[side].photo)))) throw new Error('年度照片無效，未封存。');
          if (options.method === 'manual' && options.cropConfirmed !== true) throw new Error('請先確認紀念章照片構圖。');
          const visits = policy.annualVisits(readVisits.result, year);
          const allVisits = readVisits.result.filter(row => row?.verified === true && !row.deleted);
          const allTemples = readJourneys.result.flatMap(journey => Array.isArray(journey.templeSnapshot) ? journey.templeSnapshot : []);
          const achievements = window.mazuAchievements?.calculate(allTemples, allVisits);
          if (!achievements) throw new Error('無法建立成就快照。');
          const time = timestamp.toISOString();
          if (resealing && (!Number.isFinite(Date.parse(existing.firstArchivedAt)) || !Number.isFinite(Date.parse(existing.lastArchivedAt)) || timestamp.getTime() < Date.parse(existing.lastArchivedAt))) throw new Error('封存時間異常，舊快照仍保留。');
          if (resealing && hasUnrecognizedSnapshotDetails(existing)) throw new Error('舊快照包含無法安全轉移的欄位，未重新封存。');
          const snapshot = {
            ...(resealing ? existing : {}),
            key: PREFIX + year, kind: 'annual-archive', schemaVersion: 1, year,
            artworkVersion: approved.artwork.set.version,
            status: 'archived', firstArchivedAt: resealing ? existing.firstArchivedAt : time, lastArchivedAt: time, archiveMethod: options.method,
            story: { departure: snapshotStory.departure, encounter: snapshotStory.encounter },
            stampTransform: story.stampTransform || { x: 0, y: 0, scale: 1 },
            visits,
            formalTempleIds: [...new Set(visits.map(v => v.templeId || v.id))],
            lifetimeAchievements: achievements.achievements.map(({ id, current, unlocked }) => ({ id, current, unlocked }))
          };
          writeArtwork(meta,allMeta.result,approved.artwork,[year]);
          if (resealing) {
            meta.put(snapshot);
            meta.put({ ...story, userUnsealed: false, revision: crypto.randomUUID() });
          } else meta.add(snapshot);
          result = { status: resealing ? 'resealed' : 'archived', year };
        } catch (error) { reason = error.message; transaction.abort(); }
      };
      [readStory, readArchive, readVisits, readJourneys, readSettings, readClock, readDeleted, readHold, allMeta].forEach(request => { request.onsuccess = ready; });
      transaction.oncomplete = () => {
        if (result?.status === 'archived' || result?.status === 'resealed') window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail:{ year, annualChanged:true } }));
        resolve(result);
      };
      transaction.onabort = () => reject(transaction.error || new Error(reason || '封存交易已回復。'));
      transaction.onerror = () => {};
    });
  }
  async function unseal(year, options = {}) {
    if (!editingTestGate() || !validYear(year) || options.confirmed !== true) throw new Error('請先確認解除封存，或此功能尚未開放。');
    const database = await window.mazuJourneys.open();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction('journeyMeta', 'readwrite');
      const meta = transaction.objectStore('journeyMeta');
      const archive = meta.get(PREFIX + year), story = meta.get(STORY_PREFIX + year), deleted = meta.get(`annual-deleted:${year}`);
      let remaining = 3, reason = '';
      const ready = () => {
        if (--remaining) return;
        try {
          const snapshot = archive.result, draft = story.result;
          if (deleted.result !== undefined || !snapshot || snapshot.kind !== 'annual-archive' || snapshot.year !== year || snapshot.status !== 'archived' || !draft || draft.kind !== 'pilgrimage-story' || draft.year !== year || draft.userUnsealed === true) throw new Error('年度封存資料狀態不一致，未解除封存。');
          meta.put({ ...snapshot, status: 'unsealed' });
          meta.put({ ...draft, userUnsealed: true, revision: crypto.randomUUID() });
        } catch (error) { reason = error.message; transaction.abort(); }
      };
      archive.onsuccess = ready; story.onsuccess = ready; deleted.onsuccess = ready;
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error || new Error(reason || '解除封存失敗，原快照仍保留。'));
      transaction.onerror = () => {};
    });
    window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail: { year, annualChanged: true } }));
    return { status: 'unsealed', year };
  }
  async function listYears() {
    if (!editingTestGate()) throw new Error('年度管理尚未開放。');
    const database = await window.mazuJourneys.open();
    return new Promise((resolve, reject) => {
      const t = database.transaction('journeyMeta', 'readonly');
      const r = t.objectStore('journeyMeta').getAll();
      r.onsuccess = () => resolve([...new Set(r.result.filter(row => (row?.kind === 'pilgrimage-story' || row?.kind === 'annual-archive') && validYear(row.year)).map(row => row.year))].sort((a, b) => b - a));
      r.onerror = () => reject(r.error);
    });
  }
  // Preview and delete whole records only: never issue deletes against the
  // visits, journeys, certificates, or any separate image store. IndexedDB
  // retains any Blob still referenced by those records.
  async function inspectDeletion(year) {
    await window.mazuJourneys.ensureStampMigration();
    if (!editingTestGate() || !validYear(year)) throw new Error('年度管理尚未開放。');
    const database = await window.mazuJourneys.open();
    const records = await new Promise((resolve, reject) => {
      const names = [...database.objectStoreNames], t = database.transaction(names, 'readonly');
      const requests = names.map(name => t.objectStore(name).getAll());
      t.oncomplete = () => resolve(Object.fromEntries(names.map((name, index) => [name, requests[index].result])));
      t.onabort = () => reject(t.error || new Error('照片引用檢查失敗。'));
    });
    const rows = records.journeyMeta;
    const story = rows.find(row => row.key === STORY_PREFIX + year) || null;
    const snapshot = rows.find(row => row.key === PREFIX + year) || null;
    if (!story && !snapshot) throw new Error('找不到指定年度紀念冊。');
    if (rows.some(row => row.key === `annual-deleted:${year}`)) throw new Error('年度刪除標記已存在。');
    if (rows.some(row => !row.key?.startsWith('encounter:history:') && !row.key?.startsWith('encounter:free:') && !row.key?.startsWith('story-deleted:') && (row?.year === year || typeof row?.key === 'string' && row.key.endsWith(`:${year}`)) && ![STORY_PREFIX + year, PREFIX + year, `annual-recreated:${year}`, `annual-artwork:${year}`].includes(row.key))) throw new Error('年度資料包含未識別的獨立紀錄，已停止刪除。');
    const artworkRef=rows.find(row=>row.key===`annual-artwork:${year}`);
    if (artworkRef && (!snapshot || artworkRef.kind!=='annual-artwork' || artworkRef.schemaVersion!==1 || artworkRef.year!==year || !/^sha256:[a-f0-9]{64}$/.test(artworkRef.version) || unknown(artworkRef,['key','kind','schemaVersion','year','version']))) throw new Error('年度素材引用無法安全辨識。');
    if (!story || story.kind !== 'pilgrimage-story' || story.year !== year || story.schemaVersion !== 1 || (story.status != null && story.status !== 'draft') ||
        unknown(story, ['key','kind','schemaVersion','year','createdAt','updatedAt','departure','encounter','systemBlank','revision','status','userUnsealed','stampTransform'])) throw new Error('年度紀錄含無法安全辨識的欄位。');
    for (const side of ['departure','encounter']) {
      const data = story[side];
      if (data != null && (typeof data !== 'object' || Array.isArray(data) || (data.photo != null && !validImage(data.photo)) || unknown(data, ['photo','mood','reflection','transform','updatedAt','assistantTransform']) || unknown(data.transform, ['x','y','scale']))) throw new Error('年度照片或引用含無法安全辨識的資料。');
      if (data && Object.prototype.hasOwnProperty.call(data,'assistantTransform') && (side!=='departure' || !validStampTransform(data.assistantTransform))) throw new Error('年度助手構圖資料無法安全辨識。');
    }
    if (unknown(story.stampTransform, ['x','y','scale'])) throw new Error('年度構圖含無法安全辨識的欄位。');
    if (snapshot && (snapshot.kind !== 'annual-archive' || snapshot.year !== year || snapshot.schemaVersion !== 1 ||
        !['archived','unsealed'].includes(snapshot.status) || (snapshot.status === 'unsealed') !== (story.userUnsealed === true) ||
        unknown(snapshot, ['key','kind','schemaVersion','year','status','firstArchivedAt','lastArchivedAt','archiveMethod','story','stampTransform','visits','formalTempleIds','lifetimeAchievements','artworkVersion']) || hasUnrecognizedSnapshotDetails(snapshot))) throw new Error('年度快照含無法安全辨識的欄位。');
    if (snapshot && Object.prototype.hasOwnProperty.call(snapshot,'artworkVersion') && (!artworkRef || artworkRef.version!==snapshot.artworkVersion)) throw new Error('年度快照與素材引用不一致。');
    if (!snapshot && story.userUnsealed === true) throw new Error('年度資料狀態不一致。');
    // Compare bytes, not object identity: IndexedDB structured-clones Blob
    // wrappers. This is a conservative content match, not proof that two
    // values use the same underlying physical storage.
    const collectBlobs = (value, out) => {
      if (value instanceof Blob) { out.push(value); return; }
      if (Array.isArray(value)) { value.forEach(item => collectBlobs(item, out)); return; }
      if (value && typeof value === 'object') Object.values(value).forEach(item => collectBlobs(item, out));
    };
    const targetPhotos = [], otherPhotos = [];
    collectBlobs(story, targetPhotos); collectBlobs(snapshot, targetPhotos);
    for (const [name, values] of Object.entries(records)) {
      for (const value of values) {
        if (name === 'journeyMeta' && (value.key === STORY_PREFIX + year || value.key === PREFIX + year)) continue;
        collectBlobs(value, otherPhotos);
      }
    }
    const targetSizes = new Set(targetPhotos.map(photo => `${photo.type}:${photo.size}`));
    const targetDigests = new Set((await Promise.all(targetPhotos.map(deletionComparable))).map(value => JSON.stringify(value)));
    const matchedReferences = (await Promise.all(otherPhotos.filter(photo => targetSizes.has(`${photo.type}:${photo.size}`)).map(deletionComparable))).filter(value => targetDigests.has(JSON.stringify(value))).length;
    const preview = { year, story, snapshot, photoReferences:{ targetCount:targetPhotos.length, matchingOtherValues:matchedReferences } };
    deletionPreviews.set(preview, { year, expected:JSON.stringify(await deletionComparable(records)) });
    return preview;
  }
  async function deletionComparable(value) {
    if (value instanceof Blob) {
      const buffer = await value.arrayBuffer();
      const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
      return { type:'blob', blobType:value.type, blobSize:value.size, digest:Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('') };
    }
    if (Array.isArray(value)) return { type:'array', value:await Promise.all(value.map(deletionComparable)) };
    if (value && typeof value === 'object') {
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) throw new Error('無法安全比對此資料類型。');
      const entries = [];
      for (const key of Object.keys(value).sort()) entries.push([key, await deletionComparable(value[key])]);
      return { type:'object', entries };
    }
    if (value === undefined) return { type:'undefined' };
    if (value === null) return { type:'null' };
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('無法安全比對此數值。');
    if (!['string', 'number', 'boolean'].includes(typeof value)) throw new Error('無法安全比對此資料類型。');
    return { type:typeof value, value };
  }
  async function deleteYear(preview, options = {}) {
    const year = preview?.year;
    const approved = preview && deletionPreviews.get(preview);
    if (!editingTestGate() || !approved || approved.year !== year || !validYear(year) || options.confirmedYear !== String(year)) throw new Error('請確認指定年度。');
    const expected = approved.expected;
    const database = await window.mazuJourneys.open();
    await new Promise((resolve, reject) => {
      const names = [...database.objectStoreNames];
      const t = database.transaction(names, 'readwrite'), store = t.objectStore('journeyMeta');
      const reads = names.map(name => t.objectStore(name).getAll()), marker = store.get(`annual-deleted:${year}`);
      let remaining = reads.length + 1, error = '';
      const ready = () => {
        if (--remaining) return;
        if (marker.result !== undefined) { error = '年度資料已變更。'; t.abort(); return; }
        let finished = false, identical = false;
        const records = Object.fromEntries(names.map((name, index) => [name, reads[index].result]));
        deletionComparable(records).then(value => { identical = JSON.stringify(value) === expected; finished = true; }).catch(() => { finished = true; });
        const keepAlive = () => {
          const request = store.get('__annual_delete_keepalive__');
          request.onsuccess = () => {
            if (!finished) { keepAlive(); return; }
            if (!identical) { error = '年度資料已變更，請重新確認。'; t.abort(); return; }
            store.delete(STORY_PREFIX + year);
            store.delete(PREFIX + year);
            store.delete(`annual-artwork:${year}`);
            store.add({ key:`annual-deleted:${year}`, kind:'annual-deleted', schemaVersion:1, year, deletedAt:new Date().toISOString() });
          };
        };
        keepAlive();
      };
      [...reads,marker].forEach(request => { request.onsuccess = ready; });
      t.oncomplete = resolve; t.onabort = () => reject(t.error || new Error(error || '刪除交易已回復。')); t.onerror = () => {};
    });
    window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail:{ year, annualChanged:true } }));
    return { year, status:'deleted' };
  }
  async function recreateCurrentYear(options = {}) {
    if (!editingTestGate() || options.confirmed !== true) throw new Error('請先確認重新建立，或此功能尚未開放。');
    const year = window.mazuJourneys.taiwanYear(), database = await window.mazuJourneys.open();
    await new Promise((resolve, reject) => {
      const t = database.transaction('journeyMeta', 'readwrite'), store = t.objectStore('journeyMeta');
      const marker = store.get(`annual-deleted:${year}`), story = store.get(STORY_PREFIX + year), archive = store.get(PREFIX + year), clock = store.get(CLOCK_KEY), history = store.get(`annual-recreated:${year}`);
      let remaining = 5, reason = '';
      const ready = () => {
        if (--remaining) return;
        try {
          const value = marker.result;
          if (!value || value.key !== `annual-deleted:${year}` || value.kind !== 'annual-deleted' || value.schemaVersion !== 1 || value.year !== year || typeof value.deletedAt !== 'string' || !Number.isFinite(Date.parse(value.deletedAt)) || unknown(value, ['key','kind','schemaVersion','year','deletedAt'])) throw new Error('刪除標記無法確認。');
          if (story.result !== undefined || archive.result !== undefined) throw new Error('年度資料已變更，無法重新建立。');
          if (clock.result && (!validYear(clock.result.highestYear) || year !== clock.result.highestYear)) throw new Error('年度時鐘資料異常或新年度尚待確認，未重新建立。');
          if (history.result !== undefined && (history.result.kind !== 'annual-recreated' || history.result.year !== year || history.result.schemaVersion !== 1 || typeof history.result.deletedAt !== 'string' || !Number.isFinite(Date.parse(history.result.deletedAt)) || typeof history.result.recreatedAt !== 'string' || !Number.isFinite(Date.parse(history.result.recreatedAt)) || unknown(history.result, ['key','kind','schemaVersion','year','deletedAt','recreatedAt']))) throw new Error('既有重建紀錄需先完成相容性處理。');
          const now = new Date().toISOString();
          store.add({ key:STORY_PREFIX + year, kind:'pilgrimage-story', schemaVersion:1, year, createdAt:now, updatedAt:now, departure:null, encounter:null, systemBlank:true, revision:crypto.randomUUID() });
          // Preserve the deletion generation separately so old backups cannot
          // be mistaken for this new blank album during future imports.
          store.put({ key:`annual-recreated:${year}`, kind:'annual-recreated', schemaVersion:1, year, deletedAt:value.deletedAt, recreatedAt:now });
          store.delete(`annual-deleted:${year}`);
        } catch (error) { reason = error.message; t.abort(); }
      };
      [marker,story,archive,clock,history].forEach(request => { request.onsuccess = ready; });
      t.oncomplete = resolve; t.onabort = () => reject(t.error || new Error(reason || '重新建立失敗，原刪除狀態仍保留。')); t.onerror = () => {};
    });
    window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed', { detail:{ year, annualChanged:true } }));
    return { year, status:'recreated' };
  }
  async function get(year) {
    if (!validYear(year)) throw new Error('年度不正確。');
    const database = await window.mazuJourneys.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('journeyMeta', 'readonly');
      const req = transaction.objectStore('journeyMeta').get(PREFIX + year);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function isDeleted(year) {
    if (!validYear(year)) throw new Error('年度不正確。');
    const database = await window.mazuJourneys.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('journeyMeta', 'readonly');
      const request = transaction.objectStore('journeyMeta').get(`annual-deleted:${year}`);
      request.onsuccess = () => resolve(request.result !== undefined);
      request.onerror = () => reject(request.error);
    });
  }
  async function setAutoEnabled(enabled) {
    if (!testGate || typeof enabled !== 'boolean') throw new Error('年度自動封存設定尚未啟用。');
    const database = await window.mazuJourneys.open();
    await new Promise((resolve, reject) => {
      const t = database.transaction('journeyMeta', 'readwrite');
      t.objectStore('journeyMeta').put({ key: SETTING_KEY, enabled });
      t.oncomplete = resolve; t.onabort = () => reject(t.error || new Error('設定未儲存。'));
    });
  }
  async function scan(now = new Date()) {
    if (!testGate) return { status: 'gated' };
    const policy = POLICY(), currentYear = policy.taiwanYear(now);
    if (!currentYear) return { status: 'invalid-clock' };
    const database = await window.mazuJourneys.open();
    const input = await new Promise((resolve, reject) => {
      const t = database.transaction(['journeyMeta', 'journeyVisits'], 'readwrite');
      const meta = t.objectStore('journeyMeta');
      const rows = meta.getAll(), visits = t.objectStore('journeyVisits').getAll();
      let output, evaluated = false;
      visits.onsuccess = () => {
        // Both requests are queued in the same transaction; defer until both complete.
        if (rows.readyState === 'done') evaluate();
      };
      rows.onsuccess = () => { if (visits.readyState === 'done') evaluate(); };
      function evaluate() {
        if (evaluated) return;
        evaluated = true;
        const clock = rows.result.find(row => row.key === CLOCK_KEY);
        const setting = rows.result.find(row => row.key === SETTING_KEY);
        if (clock && (!validYear(clock.highestYear) || Object.keys(clock).some(key=>!['key','highestYear'].includes(key)))) {
          output = {status:'invalid-clock',currentYear,createCurrentDraft:false,years:[]}; return;
        }
        if (!clock && (rows.result.some(row=>row?.kind==='pilgrimage-story' && validYear(row.year) && row.year<currentYear) ||
            visits.result.some(row=>row?.verified===true && !row.deleted && policy.taiwanYear(row.time) && policy.taiwanYear(row.time)<currentYear))) {
          output = {status:'unanchored-clock',currentYear,createCurrentDraft:false,years:[]}; return;
        }
        if (clock && validYear(clock.highestYear) && currentYear > clock.highestYear) {
          output = { status:'awaiting-confirmation', previousYear:clock.highestYear, currentYear, createCurrentDraft:false, years:[] };
          return;
        }
        const stories = rows.result.filter(row => row.kind === 'pilgrimage-story');
        const deletedYears = new Set(rows.result.filter(row => typeof row?.key === 'string' && /^annual-deleted:\d{4}$/.test(row.key)).map(row => Number(row.key.slice(-4))));
        const hold=rows.result.find(row=>row.key===BASELINE_HOLD_KEY);
        const plan = policy.plan({ now, lastObservedYear: clock?.highestYear ?? null, enabled: setting?.enabled !== false && !hold, stories: stories.filter(row => !deletedYears.has(row.year)), visits: visits.result.filter(row => !deletedYears.has(policy.taiwanYear(row.time))) });
        output = plan;
        if (plan.status === 'ok') {
          meta.put({ key: CLOCK_KEY, highestYear: currentYear });
          if (!setting) meta.add({ key: SETTING_KEY, enabled: true });
        }
      }
      t.oncomplete = () => resolve(output); t.onabort = () => reject(t.error || new Error('年度檢查失敗。'));
    });
    if (input.status !== 'ok') return input;
    const results = [];
    for (const row of input.years.filter(item => item.action === 'archive')) {
      try { results.push(await archive(row.year, { method: 'auto', now })); }
      catch (error) { results.push({ status: 'failed', year: row.year, error: error.message }); }
    }
    return { ...input, results };
  }
  async function inspectRollover() {
    if (!testGate || !editingTestGate()) throw new Error('年度跨年確認尚未開放。');
    const now = clockNow(), targetYear = POLICY().taiwanYear(now), database = await window.mazuJourneys.open();
    const records = await new Promise((resolve,reject) => {
      const t=database.transaction(['journeyMeta','journeyVisits','journeys'],'readonly');
      const names=['journeyMeta','journeyVisits','journeys'], reads=names.map(n=>t.objectStore(n).getAll());
      t.oncomplete=()=>resolve(Object.fromEntries(names.map((n,i)=>[n,reads[i].result])));
      t.onabort=()=>reject(t.error || new Error('年度資料讀取失敗。'));
    });
    const clock=records.journeyMeta.find(row=>row.key===CLOCK_KEY);
    if ((clock && (!validYear(clock.highestYear) || Object.keys(clock).some(k=>!['key','highestYear'].includes(k)) || targetYear<=clock.highestYear)) || !targetYear) throw new Error('目前沒有可確認的新年度。');
    if (!clock && records.journeyMeta.some(row=>row.key===BASELINE_HOLD_KEY)) throw new Error('年度基準資料不一致。');
    let artwork=null, artworkYears=[];
    if (clock) {
      const rows=records.journeyMeta, setting=rows.find(row=>row.key===SETTING_KEY), deleted=new Set(rows.filter(row=>typeof row?.key==='string'&&/^annual-deleted:\d{4}$/.test(row.key)).map(row=>Number(row.key.slice(-4))));
      const stories=rows.filter(row=>row.kind==='pilgrimage-story'&&!deleted.has(row.year));
      const plan=POLICY().plan({now,lastObservedYear:clock.highestYear,enabled:setting?.enabled!==false&&!rows.some(row=>row.key===BASELINE_HOLD_KEY),stories,visits:records.journeyVisits});
      const pending=plan.years.filter(row=>row.action==='archive'&&!rows.some(value=>value.key===PREFIX+row.year));
      for (const item of pending) await validateOptionalPhotos(stories.find(row=>row.year===item.year));
      artworkYears=pending.map(row=>row.year);
      if (artworkYears.length) artwork=await prepareArtwork(records,artworkYears);
    }
    const expected=JSON.stringify(await deletionComparable(records));
    const checkedAt=clockNow();
    if (dayKey(checkedAt)!==dayKey(now) || POLICY().taiwanYear(checkedAt)!==targetYear) throw new Error('裝置日期已改變，請重新檢查。');
    const preview={previousYear:clock?.highestYear ?? null,targetYear,date:dayKey(now)};
    rolloverPreviews.set(preview,{expected,...preview,artwork,artworkYears,wallTime:checkedAt.getTime(),monotonicTime:performance.now()});
    return preview;
  }
  async function inspectVisitYear(key, year) {
    if (!testGate || !editingTestGate() || typeof key!=='string' || !validYear(year)) throw new Error('年度確認資料不正確。');
    const db=await window.mazuJourneys.open();
    const rows=await new Promise((resolve,reject)=>{
      const t=db.transaction(['journeyMeta','journeyVisits'],'readonly'), visit=t.objectStore('journeyVisits').get(key), meta=t.objectStore('journeyMeta').getAll();
      t.oncomplete=()=>resolve({visit:visit.result,meta:meta.result});t.onabort=()=>reject(t.error||new Error('打卡資料讀取失敗。'));
    });
    const clock=rows.meta.find(row=>row.key===CLOCK_KEY);
    if (!rows.visit || rows.visit.annualTimeUncertain!==true || rows.visit.deleted || rows.visit.verified!==true || !clock || !validYear(clock.highestYear) || year>clock.highestYear ||
        rows.meta.some(row=>row.key===PREFIX+year || row.key===`annual-deleted:${year}`)) throw new Error('此年度無法安全歸屬；既有快照或刪除狀態受保護。');
    const preview={key,year};visitYearPreviews.set(preview,{key,year,expected:JSON.stringify(await deletionComparable(rows))});return preview;
  }
  async function confirmVisitYear(preview) {
    const approved=visitYearPreviews.get(preview);
    if (!testGate || !editingTestGate() || !approved) throw new Error('請重新確認打卡年度。');
    visitYearPreviews.delete(preview);const db=await window.mazuJourneys.open();
    await new Promise((resolve,reject)=>{
      const t=db.transaction(['journeyMeta','journeyVisits'],'readwrite'), meta=t.objectStore('journeyMeta'), visits=t.objectStore('journeyVisits');
      const vr=visits.get(approved.key), mr=meta.getAll();let left=2,reason='';
      const ready=()=>{
        if (--left) return;
        const rows={visit:vr.result,meta:mr.result};let done=false,same=false;
        deletionComparable(rows).then(value=>{same=JSON.stringify(value)===approved.expected;done=true}).catch(()=>done=true);
        const tick=()=>{const q=meta.get('__visit_year_keepalive__');q.onsuccess=()=>{
          if(!done)return tick();
          const clock=rows.meta.find(row=>row.key===CLOCK_KEY), now=clockNow();
          if(!same || !clock || !validYear(clock.highestYear) || POLICY().taiwanYear(now)!==clock.highestYear || approved.year>clock.highestYear ||
             rows.meta.some(row=>row.key===PREFIX+approved.year || row.key===`annual-deleted:${approved.year}`) || rows.visit?.annualTimeUncertain!==true) {
            reason='日期或打卡資料已變更，請重新確認。';t.abort();return;
          }
          visits.put({...rows.visit,annualTimeUncertain:false,annualAssignedYear:approved.year});
        }};tick();
      };
      vr.onsuccess=ready;mr.onsuccess=ready;t.oncomplete=resolve;t.onabort=()=>reject(t.error||new Error(reason||'年度確認失敗，原始紀錄仍保留。'));t.onerror=()=>{};
    });
    window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed',{detail:{annualChanged:true}}));
    return {status:'confirmed',key:approved.key,year:approved.year};
  }
  async function confirmRollover(preview) {
    const approved=rolloverPreviews.get(preview);
    if (!testGate || !editingTestGate() || !approved) throw new Error('請重新檢查新年度。');
    rolloverPreviews.delete(preview);
    const database=await window.mazuJourneys.open(), policy=POLICY();
    const outcome=await new Promise((resolve,reject)=>{
      const names=['journeyMeta','journeyVisits','journeys'], t=database.transaction(names,'readwrite'), meta=t.objectStore('journeyMeta');
      const reads=names.map(n=>t.objectStore(n).getAll()); let left=reads.length, reason='', output;
      const ready=()=>{
        if (--left) return;
        const records=Object.fromEntries(names.map((n,i)=>[n,reads[i].result]));
        let finished=false, identical=false;
        deletionComparable(records).then(value=>{identical=JSON.stringify(value)===approved.expected;finished=true}).catch(()=>{finished=true});
        const tick=()=>{
          const keep=meta.get('__rollover_keepalive__');
          keep.onsuccess=()=>{
            if (!finished) return tick();
            try {
              const now=clockNow(), year=policy.taiwanYear(now), clock=records.journeyMeta.find(row=>row.key===CLOCK_KEY);
              const drift=Math.abs((now.getTime()-approved.wallTime)-(performance.now()-approved.monotonicTime));
              if (!identical || year!==approved.targetYear || dayKey(now)!==approved.date || drift>5000 || (clock?.highestYear ?? null)!==approved.previousYear) throw new Error('日期或年度資料已改變，請重新確認。');
              const rows=records.journeyMeta, setting=rows.find(row=>row.key===SETTING_KEY), stories=rows.filter(row=>row.kind==='pilgrimage-story');
              if (approved.previousYear===null) {
                if (rows.some(row=>row.key===BASELINE_HOLD_KEY)) throw new Error('年度基準資料已改變。');
                meta.add({key:BASELINE_HOLD_KEY,year,confirmedAt:now.toISOString()});
                meta.add({key:CLOCK_KEY,highestYear:year});
                output={status:'baseline-confirmed',previousYear:null,currentYear:year,years:[]};
                return;
              }
              const deleted=new Set(rows.filter(row=>typeof row?.key==='string' && /^annual-deleted:\d{4}$/.test(row.key)).map(row=>Number(row.key.slice(-4))));
              const plan=policy.plan({now,lastObservedYear:clock.highestYear,enabled:setting?.enabled!==false && !rows.some(row=>row.key===BASELINE_HOLD_KEY),stories:stories.filter(row=>!deleted.has(row.year)),visits:records.journeyVisits.filter(row=>!deleted.has(policy.taiwanYear(row.time)))});
              if (plan.status!=='ok') throw new Error('年度狀態無法確認。');
              const temples=records.journeys.flatMap(j=>Array.isArray(j.templeSnapshot)?j.templeSnapshot:[]);
              const achievements=window.mazuAchievements?.calculate(temples,records.journeyVisits.filter(v=>v?.verified===true&&!v.deleted));
              if (!achievements) throw new Error('無法建立年度成就快照。');
              const archiveYears=plan.years.filter(v=>v.action==='archive'&&!rows.some(row=>row.key===PREFIX+v.year)).map(v=>v.year);
              if (JSON.stringify(archiveYears)!==JSON.stringify(approved.artworkYears)) throw new Error('年度素材預覽已改變。');
              if (archiveYears.length) { if (!approved.artwork) throw new Error('年度素材尚未準備。'); writeArtwork(meta,rows,approved.artwork,archiveYears); }
              for (const item of plan.years.filter(v=>v.action==='archive')) {
                const story=stories.find(s=>s.year===item.year);
                if (rows.some(row=>row.key===PREFIX+item.year)) continue;
                for (const side of ['departure','encounter']) if (story?.[side] !== null && (!story?.[side] || !Object.prototype.hasOwnProperty.call(story[side],'photo') || (story[side].photo !== null && !validImage(story[side].photo)))) throw new Error('年度照片無效。');
                const visits=policy.annualVisits(records.journeyVisits,item.year), time=now.toISOString();
                meta.add({key:PREFIX+item.year,kind:'annual-archive',schemaVersion:1,year:item.year,artworkVersion:approved.artwork.set.version,status:'archived',firstArchivedAt:time,lastArchivedAt:time,archiveMethod:'auto',story:{departure:story.departure,encounter:story.encounter},stampTransform:story.stampTransform||{x:0,y:0,scale:1},visits,formalTempleIds:[...new Set(visits.map(v=>v.templeId||v.id))],lifetimeAchievements:achievements.achievements.map(({id,current,unlocked})=>({id,current,unlocked}))});
              }
              if (!deleted.has(year) && !rows.some(row=>row.key===STORY_PREFIX+year)) {
                const time=now.toISOString();
                meta.add({key:STORY_PREFIX+year,kind:'pilgrimage-story',schemaVersion:1,year,createdAt:time,updatedAt:time,departure:null,encounter:null,systemBlank:true,revision:crypto.randomUUID()});
              }
              meta.put({key:CLOCK_KEY,highestYear:year});
              if (!setting) meta.add({key:SETTING_KEY,enabled:true});
              output={status:'confirmed',previousYear:approved.previousYear,currentYear:year,years:plan.years};
            } catch(e) {reason=e.message;t.abort()}
          };
        }; tick();
      };
      reads.forEach(r=>r.onsuccess=ready);
      t.oncomplete=()=>resolve(output); t.onabort=()=>reject(t.error||new Error(reason||'跨年交易失敗，原資料仍保留。')); t.onerror=()=>{};
    });
    window.dispatchEvent(new CustomEvent('mazu-pilgrimage-story-changed',{detail:{annualChanged:true,year:approved.targetYear}}));
    return outcome;
  }
  window.mazuAnnualArchiveStore = { archive, prepareArchive, unseal, listYears, inspectDeletion, deleteYear, recreateCurrentYear, getStampDraft, saveStampTransform, getAssistantDraft, saveAssistantTransform, inspectRollover, confirmRollover, inspectVisitYear, confirmVisitYear, get, isDeleted, scan, setAutoEnabled, testGate, editingTestGate };
})();
