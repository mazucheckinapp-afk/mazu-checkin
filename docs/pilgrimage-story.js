(() => {
  const SIDES = {
    departure: {
      name: '啟程',
      action: '啟程照片',
      saved: '我們啟程了！',
      moods: ['期待', '興奮', '好奇', '平靜', '祈願', '其他'],
      reflectionLabel: '啟程的初衷／心得（選填）'
    },
    encounter: {
      name: '遇見',
      action: '遇見照片',
      saved: '遇見照片已儲存，待未來封存旅程。',
      moods: ['感恩', '喜悅', '感動', '不捨', '成長', '其他'],
      reflectionLabel: '遇見的初衷／心得（選填）'
    }
  };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const defaultTransform = () => ({ x: 0, y: 0, scale: 1 });
  let storyYear;
  let story = null;
  let annualArchive = null;
  let annualArtworkVersion = null;
  let storyArtwork = null, annualArtworkError = '';
  let editorArtworkUrl = null, storyEditorOpening = false;
  let annualDeleted = false;
  let annualClockPending = false;
  let annualNewVisits = false;
  let annualBusy = false;
  window.mazuStoryBusy = () => Boolean(annualBusy || storyEditorOpening || draft?.busy);
  let annualLoadVersion = 0;
  let dialog;
  let draft = null;
  let opener = null;
  let previewUrl = null;
  let otherPreviewUrl = null;
  let previewBlob = null;
  let boardUrls = {}, boardOwned = {}, boardVersions = {}, boardReleased = false;
  let selectionVersion = 0;
  const photoRetries = {};
  let mainStatus = '';
  const pointers = new Map();
  let dragStart = null;
  let pinchStart = null;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const sideConfig = side => SIDES[side];
  const storyRoot = () => document.getElementById('pilgrimageStory');
  const hasPhoto = side => Boolean(story?.[side]?.photo);
  const revoke = url => { if (url) URL.revokeObjectURL(url); };
  const clearBoardUrls = () => { Object.keys(SIDES).forEach(side => {boardVersions[side]=(boardVersions[side]||0)+1;const image=$(`[data-story-photo="${side}"]`,storyRoot());if(image)image.removeAttribute('src');(boardOwned[side]||new Set()).forEach(revoke);delete boardOwned[side];delete boardUrls[side]}); };
  const clearPreviewUrl = () => { revoke(previewUrl); previewUrl = null; previewBlob = null; };
  const safeText = value => typeof value === 'string' ? value : '';
  const imageAlt = side => `已儲存的${sideConfig(side).action}`;

  function updateMainStatus(message = mainStatus) {
    mainStatus = message;
    const status = $('#pilgrimageStoryStatus');
    if (status) status.textContent = message;
  }

  function setPhotoTransform(image, transform) {
    if (!image) return;
    image.style.setProperty('--story-x', `${transform?.x || 0}%`);
    image.style.setProperty('--story-y', `${transform?.y || 0}%`);
    image.style.setProperty('--story-scale', String(transform?.scale || 1));
    const board=image.closest('.story-board');
    if (image.naturalWidth && image.naturalHeight && board?.clientWidth && board?.clientHeight) {
      const w=board.clientWidth/image.naturalWidth, h=board.clientHeight/image.naturalHeight;
      image.style.setProperty('--story-cover', String(Math.max(w,h)/Math.min(w,h)));
    }
  }

  function renderSummary() {
    const host = $('#pilgrimageStorySummary');
    if (!host) return;
    host.replaceChildren();
    Object.keys(SIDES).forEach(side => {
      const entry = story?.[side];
      if (!entry || (!entry.mood && !entry.reflection)) return;
      const paragraph = document.createElement('p');
      const label = document.createElement('strong');
      label.textContent = `${sideConfig(side).name}：`;
      paragraph.append(label);
      const bits = [];
      if (entry.mood) bits.push(entry.mood);
      if (entry.reflection) bits.push(entry.reflection);
      paragraph.append(document.createTextNode(bits.join('・')));
      host.append(paragraph);
    });
  }

  function renderStory() {
    const root = storyRoot();
    if (!root) return;
    Object.keys(SIDES).forEach(side => {
      const entry = story?.[side];
      const image = $(`[data-story-photo="${side}"]`, root);
      const button = $(`[data-story-open="${side}"]`, root);
      if (image) {
        image.hidden = !entry?.photo;
        image.parentElement.hidden = !entry?.photo;
        if (entry?.photo) {
          const version=boardVersions[side]=(boardVersions[side]||0)+1;
          const url=URL.createObjectURL(entry.photo), previous=boardUrls[side], preload=new Image();(boardOwned[side] ||= new Set()).add(url);
          preload.onload=()=>{if(boardVersions[side]!==version){revoke(url);boardOwned[side]?.delete(url);return}image.onload=()=>{if(boardVersions[side]!==version||image.getAttribute('src')!==url)return;boardUrls[side]=url;if(photoRetries[side]){photoRetries[side]=0;if(!Object.values(photoRetries).some(Boolean)&&mainStatus.startsWith('照片暫時無法'))updateMainStatus('');showPhotoProtection().catch(()=>{})}(boardOwned[side]||new Set()).forEach(old=>{if(old!==url){revoke(old);boardOwned[side].delete(old)}});setPhotoTransform(image,story?.[side]?.transform)};image.onerror=()=>{if(boardVersions[side]!==version)return;image.onerror=null;if(previous)image.src=previous;else image.removeAttribute('src');revoke(url);boardOwned[side]?.delete(url);console.warn('已保存照片顯示失敗',side);retryStoredPhoto(side)};image.src=url};
          preload.onerror=()=>{revoke(url);boardOwned[side]?.delete(url);if(boardVersions[side]===version){console.warn('已保存照片預載失敗',side);retryStoredPhoto(side)}};
          preload.src=url;
          image.alt = imageAlt(side);
          setPhotoTransform(image, entry.transform);
        } else {
          boardVersions[side]=(boardVersions[side]||0)+1;image.removeAttribute('src');(boardOwned[side]||new Set()).forEach(revoke);delete boardOwned[side];delete boardUrls[side];
          image.alt = '';
          setPhotoTransform(image, defaultTransform());
        }
      }
      if (button) {
        button.disabled = annualBusy;
        button.setAttribute('aria-label', `${entry?.photo ? '編輯' : '拍攝或選擇'}${sideConfig(side).action}`);
        button.textContent = entry?.photo ? `編輯${sideConfig(side).action}` : `拍攝${sideConfig(side).action}`;
      }
    });
    renderSummary();
    renderAnnualControls();
    updateMainStatus();
  }

  function renderAnnualControls() {
    const root = storyRoot();
    const controls = root?.querySelector('[data-annual-controls]');
    if (!controls) return;
    const state = controls.querySelector('[data-annual-state]');
    state.textContent = annualArtworkError || (annualDeleted ? '此年度紀念冊已刪除。若為今年，可至朝聖指南主動重新建立。' : annualArchive ? (annualArchive.status === 'unsealed' ? '已解除封存：可編輯，原快照保留至重新封存成功。' : annualNewVisits ? '已新增年度打卡；可解除封存並重新封存以更新紀念冊。' : '已封存：請先解除封存才能編輯。') : '年度紀錄中');
    const record=controls.querySelector('[data-annual-record]');
    if (record) { record.hidden=!annualArchive; record.textContent=annualArchive ? `${annualArchive.year} 年年度紀錄｜封存時間：${new Date(annualArchive.lastArchivedAt).toLocaleString('zh-TW')}｜正式宮廟印章：${annualArchive.formalTempleIds?.length || 0}／35｜${annualArtworkError ? '素材無法驗證' : annualArtworkVersion ? `素材版本 ${annualArtworkVersion}` : '原始素材版本未記錄'}` : ''; }
    controls.querySelector('[data-annual-unseal]').hidden = annualArchive?.status !== 'archived';
    controls.querySelector('[data-annual-reseal]').hidden = annualArchive?.status !== 'unsealed';
    controls.querySelectorAll('button, select').forEach(element => { element.disabled = annualBusy; });
    const manual=controls.querySelector('[data-annual-archive]');
    const now=new Date();
    const currentYear=window.mazuAnnualArchivePolicy?.taiwanYear(now);
    manual.hidden=annualDeleted || Boolean(annualArchive) || !story || !currentYear || storyYear>currentYear;
    manual.disabled=annualBusy || annualClockPending;
  }

  function retryStoredPhoto(side) {
    updateMainStatus('照片暫時無法顯示，原資料仍保留。正在重新讀取…');
    const notice=$('[data-photo-protection]',storyRoot());if(notice){notice.hidden=false;notice.querySelector('[data-photo-protection-text]').textContent='照片暫時無法顯示，原資料仍保留；可重新載入照片。'}
    if(photoRetries[side]) { updateMainStatus('照片暫時無法讀取，原資料仍保留；可按重新載入照片。'); return; }
    photoRetries[side]=1;
    loadYear(storyYear).catch(()=>updateMainStatus('照片暫時無法讀取，原資料仍保留；可按重新載入照片。'));
  }
  async function showPhotoProtection() {
    const root=storyRoot();if(!root)return;
    let notice=$('[data-photo-protection]',root);
    if(!notice){notice=document.createElement('div');notice.dataset.photoProtection='';notice.setAttribute('role','status');notice.style.cssText='margin:12px 0;padding:14px;border:1px solid #d5ad60;border-radius:12px;background:#fcf3e1;line-height:1.6';notice.hidden=true;notice.innerHTML='<p data-photo-protection-text></p><button type="button" data-photo-reload style="min-height:44px">重新載入照片</button>';$('#pilgrimageStoryStatus',root)?.after(notice);notice.querySelector('[data-photo-reload]').addEventListener('click',async()=>{try{await loadYear(storyYear);window.dispatchEvent(new Event('mazu-photo-reload'));await showPhotoProtection();}catch{updateMainStatus('照片暫時無法讀取，原資料仍保留。')}})}
    try{const result=await window.mazuJourneys.inspectPhotoProtection();notice.hidden=!result.pending&&!Object.values(photoRetries).some(Boolean);if(result.pending)notice.querySelector('[data-photo-protection-text]').textContent='上次照片儲存尚未確認完成，請保留目前資料，勿清除網站資料；可建立含保護照片的備份，還原暫時停止，請尋求協助。'}catch{notice.hidden=false;notice.querySelector('[data-photo-protection-text]').textContent='目前無法確認照片儲存狀態，請保留網站資料並尋求協助。'}
  }
  async function loadYear(year) {
    const version=++annualLoadVersion;
    const next=await window.mazuJourneys.getHomeStory();
    if(version!==annualLoadVersion)return;
    storyYear=year;story=next;annualArchive=null;annualDeleted=false;annualArtworkError='';annualArtworkVersion=null;
    const yearNode=$('[data-story-year]',storyRoot());if(yearNode)yearNode.hidden=true;
    renderStory();
    await showPhotoProtection();
  }

  async function setupAnnualControls() {
    const root = storyRoot(), store = window.mazuAnnualArchiveStore;
    if (!root || !store?.editingTestGate()) return;
    const years = await store.listYears();
    if (story && !years.includes(storyYear)) years.unshift(storyYear);
    const section = document.createElement('div');
    section.dataset.annualControls = '';
    const label = document.createElement('label');
    label.textContent = '選擇年度：';
    const select = document.createElement('select');
    select.dataset.annualYear = '';
    years.forEach(year => select.add(new Option(`${year} 年`, String(year))));
    select.value = String(storyYear);
    label.append(select);
    const state = document.createElement('p'); state.dataset.annualState = '';
    const record = document.createElement('p'); record.dataset.annualRecord = ''; record.className = 'card';
    const unseal = document.createElement('button'); unseal.type = 'button'; unseal.dataset.annualUnseal = ''; unseal.textContent = '解除封存';
    const reseal = document.createElement('button'); reseal.type = 'button'; reseal.dataset.annualReseal = ''; reseal.textContent = '重新封存';
    const manual = document.createElement('button'); manual.type = 'button'; manual.dataset.annualArchive = ''; manual.textContent = '封存年度巡禮';
    section.append(label, state, record, unseal, reseal, manual);
    root.querySelector('.story-board')?.before(section);
    select.addEventListener('change', async () => {
      try { await loadYear(Number(select.value)); }
      catch { select.value = String(storyYear); updateMainStatus('年度資料讀取失敗，請再試一次。'); }
    });
    section.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || annualBusy || annualClockPending) return;
      const isUnseal = button.hasAttribute('data-annual-unseal');
      const isReseal = button.hasAttribute('data-annual-reseal');
      const isArchive = button.hasAttribute('data-annual-archive');
      if (!isUnseal && !isReseal && !isArchive) return;
      annualBusy = true; updateMainStatus('正在檢查年度資料與素材，請稍候…'); renderStory();
      try {
        const preview = isUnseal ? null : await store.prepareArchive(storyYear);
        const message = isUnseal ? `確定解除 ${storyYear} 年封存？原快照會保留，直到重新封存成功。` : isArchive ? `確定封存 ${storyYear} 年巡禮？照片可選填；原始打卡及目前旅程會保留。` : `確定重新封存 ${storyYear} 年？照片可選填；成功後會更新年度快照。`;
        if (!window.confirm(message)) { updateMainStatus('已取消，原有資料保持不變。'); return; }
        updateMainStatus(isUnseal ? '正在解除封存，請稍候…' : '正在封存年度資料，請稍候…');
        if (isUnseal) await store.unseal(storyYear, { confirmed: true });
        else {
          const now=undefined;
          const result = await store.archive(storyYear, { method: 'manual', cropConfirmed: true, now, preview });
          if (result.status !== (isArchive ? 'archived' : 'resealed')) throw new Error('年度狀態已改變，請重新確認。');
        }
        await loadYear(storyYear);
        updateMainStatus(isUnseal ? '已解除封存，可以編輯年度故事。' : isArchive ? '已封存年度故事。' : '已重新封存年度故事。');
      } catch (error) {
        try { await loadYear(storyYear); } catch {}
        updateMainStatus(`操作失敗，原有資料仍保留。${error.message || ''}`);
      } finally { annualBusy = false; renderStory(); }
    });
  }

  function setEditorStatus(message = '', kind = '') {
    const node = $('[data-story-editor-status]', dialog);
    if (!node) return;
    node.textContent = message;
    node.className = `story-editor-status${kind ? ` ${kind}` : ''}`;
  }

  function updateCharacterCount() {
    const textarea = $('[data-story-reflection]', dialog);
    const count = $('[data-story-character-count]', dialog);
    if (!textarea || !count || !draft) return;
    count.textContent = `${Array.from(textarea.value).length}／1000 字`;
  }

  function applyEditorTransform() {
    const viewport = $('[data-story-editor-preview]', dialog);
    const output = $('[data-story-zoom-output]', dialog);
    if (!viewport || !draft) return;
    setPhotoTransform($('[data-story-editor-image]', dialog), draft.transform);
    if (output) output.value = `${Math.round(draft.transform.scale * 100)}%`;
  }

  function updateEditorPreview() {
    if (!dialog || !draft) return;
    const viewport = $('[data-story-editor-preview]', dialog);
    const image = $('[data-story-editor-image]', dialog);
    if (!viewport || !image) return;
    if (draft.photo !== previewBlob) {
      image.removeAttribute('src');
      clearPreviewUrl();
      if (draft.photo) {
        previewBlob = draft.photo;
        previewUrl = URL.createObjectURL(draft.photo);
        const currentUrl=previewUrl, editorDraft=draft;
        image.onload = () => { if (dialog?.open && draft===editorDraft && previewUrl===currentUrl) {draft.photoError=false;draft.previewRetries=0;applyEditorTransform();const save=$('[data-story-save]',dialog);if(save)save.disabled=Boolean(draft.busy);if($('[data-story-editor-status]',dialog)?.textContent.startsWith('照片暫時無法'))setEditorStatus('');const retry=$('[data-story-retry]',dialog);if(retry)retry.hidden=true} };
        image.onerror = async () => { if(draft!==editorDraft || previewUrl!==currentUrl)return;draft.photoError=true;const retry=$('[data-story-retry]',dialog);if(retry)retry.hidden=false;const save=$('[data-story-save]',dialog);if(save)save.disabled=true;setEditorStatus('照片暫時無法讀取，原資料仍保留；可關閉後重新開啟。','error');console.warn('照片編輯預覽讀取失敗',draft.side);if(draft.previewRetries||draft.photoSelected)return;draft.previewRetries=1;try{const stored=await window.mazuJourneys.getHomeStory();if(draft!==editorDraft || previewUrl!==currentUrl || stored?.revision!==draft.revision || !stored?.[draft.side]?.photo)return;draft.photo=stored[draft.side].photo;previewBlob=null;updateEditorPreview()}catch(error){console.warn('照片編輯預覽重新讀取失敗',error)} };
        image.src = previewUrl;
      } else image.removeAttribute('src');
    }
    image.hidden = !draft.photo;
    image.parentElement.hidden = !draft.photo;
    viewport.classList.toggle('has-photo', Boolean(draft.photo));
    applyEditorTransform();
    const save = $('[data-story-save]', dialog);
    if (save) save.disabled = Boolean(draft.busy || draft.photoError);
    const remove = $('[data-story-delete]', dialog);
    if (remove) remove.hidden = !draft.hadStoredPhoto || draft.busy;
    updateCharacterCount();
  }

  function moodControls(side) {
    return sideConfig(side).moods.map(mood => `<label><input type="radio" name="storyMood" value="${mood}"> ${mood}</label>`).join('');
  }

  function buildDialog() {
    dialog = document.createElement('dialog');
    dialog.id = 'pilgrimageStoryDialog';
    dialog.className = 'story-editor-dialog';
    dialog.setAttribute('aria-labelledby', 'pilgrimageStoryEditorTitle');
    document.body.append(dialog);
    dialog.addEventListener('cancel', event => { if (draft?.busy) event.preventDefault(); });
    dialog.addEventListener('close', () => {
      selectionVersion++;
      clearPreviewUrl();
      revoke(otherPreviewUrl); otherPreviewUrl = null;
      revoke(editorArtworkUrl); editorArtworkUrl = null;
      pointers.clear();
      dragStart = null;
      pinchStart = null;
      draft = null;
      if (opener?.isConnected) opener.focus();
      opener = null;
    });
    dialog.addEventListener('click', event => {
      const target = event.target.closest('button');
      if (!target || !dialog.contains(target)) return;
      if (target.hasAttribute('data-story-cancel') && !draft?.busy) dialog.close();
      if (target.hasAttribute('data-story-source')) $(`[data-story-file="${target.dataset.storySource}"]`, dialog)?.click();
      if (target.hasAttribute('data-story-zoom')) {
        if (!draft?.photo || draft.busy) return;
        draft.transform.scale = clamp(draft.transform.scale + Number(target.dataset.storyZoom), 0.01, 4);
        applyEditorTransform();
      }
      if (target.hasAttribute('data-story-reset') && draft?.photo && !draft.busy) {
        draft.transform = defaultTransform(); applyEditorTransform();
      }
      if (target.hasAttribute('data-story-fit') && draft?.photo && !draft.busy) {
        const image=$('[data-story-editor-image]', dialog), board=$('[data-story-editor-preview]', dialog);
        if (image.naturalWidth && image.naturalHeight && board.clientWidth && board.clientHeight) {
          const w=board.clientWidth, h=board.clientHeight, cover=Math.max(w/image.naturalWidth,h/image.naturalHeight);
          draft.transform={x:draft.side==='departure'?-22:22,y:-13,scale:clamp(Math.min(w*.33/(image.naturalWidth*cover),h*.33/(image.naturalHeight*cover)),0.01,4)};
          applyEditorTransform();
        }
      }
      if (target.hasAttribute('data-story-retry') && draft && !draft.busy) { const active=draft; (async()=>{try{if(!active.photoSelected){const h=await window.mazuJourneys.getHomeStory();if(draft!==active||h?.revision!==active.revision||!h?.[active.side]?.photo)throw new Error('照片資料已變更，請重新開啟編輯。');active.photo=h[active.side].photo}active.previewRetries=1;previewBlob=null;updateEditorPreview()}catch(error){setEditorStatus(error.message||'照片重新讀取失敗，原資料仍保留。','error')}})(); }
      if (target.hasAttribute('data-story-delete')) deletePhoto();
    });
    dialog.addEventListener('submit', event => {
      if (!event.target.matches('[data-story-editor-form]')) return;
      event.preventDefault();
      saveDraft();
    });
    dialog.addEventListener('change', event => {
      const input = event.target;
      if (input.matches('[data-story-file]')) selectPhoto(input.files?.[0]);
      if (input.matches('input[name="storyMood"]') && draft) draft.mood = input.value;
    });
    dialog.addEventListener('input', event => {
      const textarea = event.target.closest('[data-story-reflection]');
      if (!textarea || !draft) return;
      draft.reflection = textarea.value;
      updateCharacterCount();
    });
    dialog.addEventListener('pointerdown', beginPointer);
    dialog.addEventListener('pointermove', movePointer);
    dialog.addEventListener('pointerup', endPointer);
    dialog.addEventListener('pointercancel', endPointer);
  }

  async function openEditor(side, source) {
    if (!SIDES[side] || !window.mazuJourneys || storyEditorOpening || dialog?.open || annualBusy) return;
    storyEditorOpening=true;
    const openingVersion=annualLoadVersion;
    let imageSource='./assets/pilgrimage-story/pilgrimage-story-template.webp';
    try {
      const src=storyArtwork?.url(imageSource) || imageSource;
      if(src.startsWith('blob:')) {const response=await fetch(src);if(!response.ok)throw new Error('年度素材無法讀取。');editorArtworkUrl=URL.createObjectURL(await response.blob());imageSource=editorArtworkUrl;}
      if(openingVersion!==annualLoadVersion || annualBusy) {revoke(editorArtworkUrl);editorArtworkUrl=null;return;}
    } catch(error) {revoke(editorArtworkUrl);editorArtworkUrl=null;updateMainStatus(error.message||'年度素材無法讀取。');return;} finally {storyEditorOpening=false;}
    if (!dialog) buildDialog();
    const stored = story?.[side] || null;
    const config = sideConfig(side);
    opener = source;
    draft = {
      side,
      photo: stored?.photo || null,
      mood: safeText(stored?.mood),
      reflection: safeText(stored?.reflection),
      transform: { ...defaultTransform(), ...(stored?.transform || {}) },
      hadStoredPhoto: Boolean(stored?.photo),
      photoSelected: false,
      photoError: false,
      revision: story?.revision || null,
      busy: false
    };
    dialog.innerHTML = `<form class="story-editor-form" data-story-editor-form><div class="story-editor-head"><div><h2 id="pilgrimageStoryEditorTitle">${config.name}・我的朝聖照片</h2><p>照片僅保存在這台裝置。可拍照或從相簿選擇，再用拖曳、雙指縮放或按鈕調整。</p></div><button type="button" class="story-editor-close" data-story-cancel aria-label="取消並關閉">×</button></div><div class="story-editor-preview story-board" data-story-editor-preview aria-label="照片裁切預覽區，可拖曳或雙指縮放"><img class="story-template" src="./assets/pilgrimage-story/pilgrimage-story-template.webp" alt=""><div class="story-photo ${side}" hidden><img data-story-editor-image alt="${config.action}預覽" hidden></div><img class="story-template-encounter" src="./assets/pilgrimage-story/pilgrimage-story-template.webp" alt="" aria-hidden="true"><img class="story-template-tape" src="./assets/pilgrimage-story/pilgrimage-story-template.webp" alt=""></div><div class="story-zoom" aria-label="照片縮放控制"><button type="button" data-story-zoom="-0.1" aria-label="縮小照片">−</button><output data-story-zoom-output aria-live="polite">100%</output><button type="button" data-story-zoom="0.1" aria-label="放大照片">＋</button></div><p class="story-gesture-help">可用一指拖曳照片、雙指縮放；也可使用放大或縮小按鈕。</p><div class="story-source-actions"><button type="button" data-story-source="camera">📷 立即拍照</button><button type="button" data-story-source="album">🖼️ 從相簿選擇</button></div><input class="story-file-input" type="file" accept="image/*" capture="environment" data-story-file="camera" tabindex="-1"><input class="story-file-input" type="file" accept="image/*" data-story-file="album" tabindex="-1"><fieldset class="story-mood-fieldset"><legend>現在的心情（選填）</legend><div class="story-moods">${moodControls(side)}</div></fieldset><label class="story-reflection-label">${config.reflectionLabel}<textarea data-story-reflection rows="4" maxlength="1000" aria-describedby="storyCharacterCount"></textarea></label><p id="storyCharacterCount" class="story-character-count" data-story-character-count>0／1000 字</p><p class="story-editor-status" data-story-editor-status role="status" aria-live="polite"></p><div class="story-editor-actions"><button type="button" data-story-retry hidden>重新載入照片</button><button type="submit" class="story-save" data-story-save>儲存${config.action}</button><button type="button" data-story-cancel>取消</button><button type="button" class="story-delete" data-story-delete hidden>刪除已儲存的${config.action}</button></div></form>`;
    dialog.querySelectorAll('.story-template,.story-template-encounter,.story-template-tape').forEach(image=>{image.src=imageSource});
    const zoomControls = $('[data-story-zoom-output]', dialog).parentElement;
    const otherSide=side==='departure'?'encounter':'departure', otherEntry=story?.[otherSide];
    if (otherEntry?.photo) {
      const layer=document.createElement('div'), img=document.createElement('img');
      layer.className=`story-photo ${otherSide}`; img.alt=''; img.dataset.storyEditorOther=otherSide; img.setAttribute('aria-hidden','true'); layer.append(img);
      $('[data-story-editor-preview]',dialog).append(layer);
      otherPreviewUrl=URL.createObjectURL(otherEntry.photo); img.onload=()=>setPhotoTransform(img,otherEntry.transform); img.src=otherPreviewUrl; setPhotoTransform(img,otherEntry.transform);
    }
    const fit = document.createElement('button'); fit.type='button'; fit.dataset.storyFit=''; fit.textContent='適合相框';
    const reset = document.createElement('button'); reset.type='button'; reset.dataset.storyReset=''; reset.textContent='恢復預設';
    const options = document.createElement('div'); options.className='story-fit-actions'; options.append(fit,reset); zoomControls.after(options);
    const textarea = $('[data-story-reflection]', dialog);
    textarea.value = draft.reflection;
    const selectedMood = $(`input[name="storyMood"][value="${draft.mood}"]`, dialog);
    if (selectedMood) selectedMood.checked = true;
    updateEditorPreview();
    dialog.showModal();
    $('[data-story-source="camera"]', dialog)?.focus();
  }

  async function fallbackCompress(file) {
    if (!file || !String(file.type || '').startsWith('image/')) throw new Error('請選擇有效的圖片檔案。');
    const url = URL.createObjectURL(file);
    const image = new Image();
    try {
      image.src = url;
      await image.decode();
      const ratio = Math.min(1, 1440 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * ratio));
      canvas.height = Math.max(1, Math.round(image.height * ratio));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('照片處理失敗。')), 'image/jpeg', .82));
    } catch {
      throw new Error('無法讀取這張照片，請改用瀏覽器支援的圖片格式。');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function selectPhoto(file) {
    if (!file || !draft || draft.busy) return;
    const token = ++selectionVersion;
    const camera = $('[data-story-file="camera"]', dialog);
    const album = $('[data-story-file="album"]', dialog);
    if (camera) camera.value = '';
    if (album) album.value = '';
    draft.busy = true;
    updateEditorPreview();
    setEditorStatus('正在壓縮照片…', 'busy');
    try {
      const prepare = window.mazuPilgrimage?.preparePhoto;
      const photo = await (typeof prepare === 'function' ? prepare(file) : fallbackCompress(file));
      if (token !== selectionVersion || !draft) return;
      draft.photo = photo;
      draft.photoError = false;
      draft.photoSelected = true;
      draft.transform = defaultTransform();
      draft.busy = false;
      updateEditorPreview();
      setEditorStatus('已選擇新照片，請調整位置後儲存。');
    } catch (error) {
      if (token !== selectionVersion || !draft) return;
      draft.busy = false;
      updateEditorPreview();
      setEditorStatus(error.message || '照片處理失敗，原有資料未變更。', 'error');
    }
  }

  function beginPointer(event) {
    const viewport = event.target.closest('[data-story-editor-preview]');
    if (!viewport || !draft?.photo || draft.busy) return;
    event.preventDefault();
    viewport.setPointerCapture?.(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) dragStart = { x: event.clientX, y: event.clientY, transform: { ...draft.transform }, rect: viewport.getBoundingClientRect() };
    if (pointers.size === 2) {
      const [first, second] = [...pointers.values()];
      pinchStart = { distance: Math.hypot(first.x - second.x, first.y - second.y), scale: draft.transform.scale };
      dragStart = null;
    }
  }

  function movePointer(event) {
    const viewport = event.target.closest('[data-story-editor-preview]');
    if (!viewport || !pointers.has(event.pointerId) || !draft?.photo || draft.busy) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size >= 2 && pinchStart) {
      const [first, second] = [...pointers.values()];
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      if (pinchStart.distance > 0) draft.transform.scale = clamp(pinchStart.scale * distance / pinchStart.distance, 0.01, 4);
    } else if (pointers.size === 1 && dragStart) {
      draft.transform.x = clamp(dragStart.transform.x + (event.clientX - dragStart.x) / dragStart.rect.width * 100, -80, 80);
      draft.transform.y = clamp(dragStart.transform.y + (event.clientY - dragStart.y) / dragStart.rect.height * 100, -80, 80);
    }
    applyEditorTransform();
  }

  function endPointer(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (pointers.size === 1) {
      const [remaining] = [...pointers.values()];
      const viewport = $('[data-story-editor-preview]', dialog);
      dragStart = viewport ? { x: remaining.x, y: remaining.y, transform: { ...draft.transform }, rect: viewport.getBoundingClientRect() } : null;
      pinchStart = null;
    } else if (!pointers.size) {
      dragStart = null;
      pinchStart = null;
    }
  }

  async function saveDraft() {
    if (!draft || draft.busy) return;
    if (draft.photoError) {setEditorStatus('照片無法讀取，原資料仍保留。','error');return;}
    if (!draft.photo) {
      setEditorStatus('請先拍攝或選擇一張照片，再儲存。', 'error');
      return;
    }
    draft.busy = true;
    updateEditorPreview();
    setEditorStatus('正在安全儲存至這台裝置…', 'busy');
    const snapshot = {
      ...(draft.photoSelected ? {photo: draft.photo} : {}),
      mood: draft.mood,
      reflection: draft.reflection,
      transform: { ...draft.transform },
      updatedAt: new Date().toISOString()
    };
    try {
      await window.mazuJourneys.saveHomeStorySide(draft.side, snapshot, draft.revision);
      story = await window.mazuJourneys.getHomeStory();
      mainStatus = sideConfig(draft.side).saved;
      renderStory();
      dialog.close();
    } catch (error) {
      if (!draft) return;
      draft.busy = false;
      updateEditorPreview();
      setEditorStatus(error.message || '儲存失敗，原有資料仍保留。', 'error');
      showPhotoProtection().catch(()=>{});
    }
  }

  async function deletePhoto() {
    if (!draft?.hadStoredPhoto || draft.busy) return;
    const name = sideConfig(draft.side).action;
    if (!window.confirm(`確定要刪除已儲存的${name}嗎？只會移除這一張個人照片，並恢復模板預設圖片。`)) return;
    draft.busy = true;
    updateEditorPreview();
    setEditorStatus('正在刪除指定照片…', 'busy');
    try {
      story = await window.mazuJourneys.deleteHomeStorySide(draft.side, draft.revision);
      mainStatus = '';
      renderStory();
      dialog.close();
    } catch (error) {
      if (!draft) return;
      draft.busy = false;
      updateEditorPreview();
      setEditorStatus(error.message || '刪除失敗，原有資料仍保留。', 'error');
    }
  }

  async function initialize() {
    const root = storyRoot();
    if (!root || !window.mazuJourneys) return;
    if (!window.mazuAnnualArchiveStore?.editingTestGate()) { root.hidden = true; return; }
    root.hidden = false;
    storyYear = window.mazuJourneys.taiwanYear();
    const yearNode = $('[data-story-year]', root);
    if (yearNode) yearNode.textContent = `${storyYear} 年`;
    try {
      await window.mazuJourneys.open();
      await window.mazuJourneys.ensurePilgrimageStory(storyYear);
      await loadYear(storyYear);
    } catch (error) {
      mainStatus = '暫時無法讀取本機故事資料；請允許網站儲存資料後重新載入。';
      root.querySelectorAll('[data-story-open]').forEach(button => { button.disabled = true; });
    }
    renderStory();
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-story-open]');
    if (button) openEditor(button.dataset.storyOpen, button);
  });
  window.addEventListener('pagehide', () => { clearBoardUrls(); storyArtwork?.dispose(); storyArtwork=null; boardReleased=true; });
  window.addEventListener('resize', () => {
    for (const side of Object.keys(SIDES)) setPhotoTransform($(`[data-story-photo="${side}"]`, storyRoot() || document), story?.[side]?.transform);
    if (dialog?.open && draft) { applyEditorTransform(); const other=$('[data-story-editor-other]',dialog); if(other) setPhotoTransform(other,story?.[other.dataset.storyEditorOther]?.transform); }
  });
  window.addEventListener('pageshow', event => { if ((event.persisted || boardReleased) && storyYear) { boardReleased=false; loadYear(storyYear).catch(()=>{boardReleased=true;updateMainStatus('照片暫時無法顯示，請重新開啟頁面。');}); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && storyYear) { boardReleased=false; loadYear(storyYear).catch(()=>{boardReleased=true;}); } });
  window.addEventListener('mazu-photo-protection-changed', () => { showPhotoProtection().catch(()=>{}); });
  window.addEventListener('mazu-home-story-changed', () => { if (!dialog?.open && storyYear) loadYear(storyYear).catch(()=>{}); });
  window.addEventListener('mazu-pilgrimage-story-changed', async event => {
    if ((!event.detail?.restored && !event.detail?.annualChanged) || !storyYear) return;
    try {
      const years=await window.mazuAnnualArchiveStore.listYears(), select=$('[data-annual-year]', storyRoot());
      if (select) {
        select.replaceChildren(...years.map(year=>new Option(`${year} 年`,String(year))));
        if (!years.includes(storyYear) && years.length) storyYear=years[0];
      }
      if (years.includes(storyYear)) await loadYear(storyYear);
    } catch {}
  });
  window.addEventListener('mazu-annual-visit-changed', async event => {
    if (storyYear && event.detail?.year===storyYear && annualArchive?.status==='archived') { try { await loadYear(storyYear); } catch {} }
  });
  window.addEventListener('mazu-annual-archive-checked', event => {
    const pending=['awaiting-confirmation','clock-rollback','unanchored-clock','invalid-clock'].includes(event.detail?.status);
    if (pending !== annualClockPending) {
      annualClockPending=pending;
      updateMainStatus(pending ? '裝置年度尚待確認；首頁照片仍可編輯。' : '');
      renderStory();
    }
  });
  document.addEventListener('DOMContentLoaded', initialize, { once: true });
})();
