(() => {
  'use strict';
  const store = window.mazuAnnualArchiveStore;
  if (!store?.editingTestGate()) return;
  const asset = './assets/pilgrimage-story/';
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const validTransform = t => Boolean(t && typeof t === 'object' && !Array.isArray(t) &&
    Object.keys(t).every(key => ['x','y','scale'].includes(key)) &&
    Number.isFinite(t.x) && t.x >= -80 && t.x <= 80 && Number.isFinite(t.y) && t.y >= -80 && t.y <= 80 &&
    Number.isFinite(t.scale) && t.scale >= 0.01 && t.scale <= 4);
  const image = (src, label = '圖片') => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`無法讀取${label}，請確認資料後再試。`));
    img.src = src;
  });
  const toBlob = canvas => new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('圖片產生失敗。')), 'image/png'));
  let section, year, archived = null, renderId = 0, editorOpening = false, annualArtwork = null;
  const canvasFor = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; return c; };
  function paint(canvas, person, frame, transform) {
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, 1024, 1024);
    c.save(); c.beginPath(); c.arc(512, 505, 295, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#f4e0c4'; c.fillRect(217, 210, 590, 590);
    const scale = Math.max(590 / person.width, 590 / person.height) * transform.scale;
    const w = person.width * scale, h = person.height * scale;
    c.drawImage(person, 512 - w / 2 + transform.x * 5.9, 505 - h / 2 + transform.y * 5.9, w, h);
    c.restore(); c.drawImage(frame, 0, 0, 1024, 1024);
  }
  async function draw(canvas, photo, transform, frameSource = asset + 'encounter-stamp-frame.webp') {
    const url = URL.createObjectURL(photo);
    try {
      const [person, frame] = await Promise.all([image(url, '遇見照片'), image(frameSource, '紀念章素材')]);
      paint(canvas, person, frame, transform);
    } finally { URL.revokeObjectURL(url); }
  }
  async function refresh() {
    if (!section) return;
    const token = ++renderId;
    const years = await store.listYears();
    const current = window.mazuJourneys.taiwanYear();
    if (!years.length) {
      archived = null;
      annualArtwork?.dispose(); annualArtwork=null;
      section.innerHTML = '<h3>第36枚・相遇紀念章</h3><p>珍藏這一年，與媽祖同行的美好回憶。</p><p>尚無可顯示的年度紀念冊。</p>';
      return;
    }
    if (!years.includes(year)) year = years.includes(current) ? current : years[0];
    const [snapshot, draft, deleted] = await Promise.all([
      store.get(year), window.mazuJourneys.getPilgrimageStory(year), store.isDeleted(year)
    ]);
    if (token !== renderId) return;
    let nextArtwork=null, artworkError='';
    try { nextArtwork=await window.mazuFixedAssetCodec.openYear(year); }
    catch (error) { artworkError=error.message || '此年度保存的素材無法讀取，資料未變更。'; }
    if (token !== renderId) { nextArtwork?.dispose(); return; }
    const previousArtwork=annualArtwork; annualArtwork=nextArtwork;
    section.dataset.artworkVersion=nextArtwork?.version || (artworkError?'invalid':'legacy');
    archived = snapshot?.status === 'archived' && snapshot.story?.encounter?.photo instanceof Blob &&
      (snapshot.stampTransform == null || validTransform(snapshot.stampTransform)) ? snapshot : null;
    section.innerHTML = '<h3>第36枚・相遇紀念章</h3><p>珍藏這一年，與媽祖同行的美好回憶。</p><label>選擇年度：<select data-encounter-year></select></label><div data-encounter-image></div><p data-encounter-state></p><div class="encounter-controls"><button type="button" data-encounter-edit>調整圓形照片構圖</button><button type="button" data-encounter-share>分享圖片</button><button type="button" data-encounter-save>儲存圖片</button></div><div class="annual-encounter-story"><strong>年度巡禮故事</strong><p data-encounter-story></p></div><p role="status" data-encounter-status></p>';
    const select = section.querySelector('[data-encounter-year]');
    years.sort((a,b) => b-a).forEach(y => select.add(new Option(`${y} 年`, String(y))));
    select.value = String(year);
    const host = section.querySelector('[data-encounter-image]');
    const state = section.querySelector('[data-encounter-state]');
    const edit = section.querySelector('[data-encounter-edit]');
    const share = section.querySelector('[data-encounter-share]');
    const save = section.querySelector('[data-encounter-save]');
    edit.disabled = deleted || !draft?.encounter?.photo || Boolean(snapshot && snapshot.status !== 'unsealed');
    share.disabled = save.disabled = !archived;
    if (artworkError) {
      archived=null; share.disabled=save.disabled=edit.disabled=true;
      state.textContent=artworkError; state.setAttribute('role','alert'); previousArtwork?.dispose(); return;
    }
    section.querySelector('[data-encounter-story]').textContent = archived?.story?.encounter?.reflection || (archived ? '這一年，與媽祖相遇的美好，珍藏在心裡。' : '封存年度故事後，這份相遇將成為專屬的紀念。');
    if (archived) {
      const canvas = canvasFor();
      try {
        await draw(canvas, archived.story.encounter.photo, archived.stampTransform || {x:0,y:0,scale:1}, nextArtwork.url(asset+'encounter-stamp-frame.webp'));
        if (token !== renderId) return;
        canvas.setAttribute('aria-label', `${year} 年個人化相遇紀念章`);
        host.append(canvas); state.textContent = '年度故事已封存。';
      } catch {
        if (token !== renderId) return;
        archived = null; share.disabled = save.disabled = true;
        const locked = document.createElement('img'); locked.src = nextArtwork.url(asset + 'encounter-stamp-locked.webp'); locked.alt = '相遇紀念章'; host.append(locked);
        state.textContent = '照片無法讀取，無法顯示彩色紀念章。';
      }
    } else {
      const locked = document.createElement('img'); locked.src = nextArtwork.url(asset + 'encounter-stamp-locked.webp'); locked.alt = '尚未封存的灰色相遇紀念章'; host.append(locked);
      state.textContent = deleted ? '此年度紀念冊已刪除。' : snapshot?.status === 'unsealed' ? '已解除封存，可調整草稿並重新封存。' : snapshot?.status === 'archived' && (snapshot.story?.encounter === null || snapshot.story?.encounter?.photo === null) ? '年度已封存；尚未設定遇見照片，相遇紀念章維持灰色。' : snapshot ? '封存資料無法安全顯示相遇紀念章。' : '年度尚未封存。';
    }
    if (snapshot && !deleted) {
      const details=document.createElement('details'); details.className='annual-encounter-story';
      const summary=document.createElement('summary'); summary.textContent=`${year} 年封存素材與紀念章`;details.append(summary);
      const note=document.createElement('p');note.textContent=nextArtwork.status==='legacy'?'原始素材版本未記錄，使用目前可取得的相容素材。':'使用此年度封存時保存的素材版本。';details.append(note);
      const add=(path,label,earned=true)=>{const img=document.createElement('img');img.src=nextArtwork.url(path);img.alt=label;img.loading='lazy';img.width=72;img.height=72;if(!earned)img.style.filter='grayscale(1)';details.append(img)};
      add('./images/passport-cover-mazu-q.webp','巡禮護照封面');
      add('./images/experience/experience-stamp-approved.webp','啟程體驗章素材');
      for(let n=1;n<=35;n++){const id=`temple_${String(n).padStart(2,'0')}`;add(`./images/stamps/${id}.webp`,`${year} 年第 ${n} 站紀念章`,snapshot.formalTempleIds.includes(id));}
      for(const [id,n] of [['classic','07'],['free','21'],['master','35']])add(`./assets/achievements/achievement_${n}.webp`,`${n} 站成就章`,Boolean(snapshot.lifetimeAchievements.find(row=>row.id===id)?.unlocked));
      section.append(details);
    }
    previousArtwork?.dispose();
  }
  async function openEditor() {
    const selected = year;
    const data = await store.getStampDraft(selected);
    const editorArtwork=await window.mazuFixedAssetCodec.openYear(selected);
    const dialog = document.createElement('dialog'); dialog.className = 'encounter-dialog';
    dialog.innerHTML = '<h2>調整相遇章照片</h2><p>使用遇見照片；拖曳或雙指縮放，首頁構圖不會改變。</p><canvas width="1024" height="1024" aria-label="圓形照片裁切預覽"></canvas><div class="encounter-controls"><button type="button" data-zoom="-0.1">縮小</button><output>100%</output><button type="button" data-zoom="0.1">放大</button><button type="button" data-fit>適合相框</button><button type="button" data-reset>恢復預設</button></div><div class="encounter-controls"><button type="button" data-save>儲存構圖</button><button type="button" data-cancel>取消</button></div><p role="status"></p>';
    document.body.append(dialog);
    const canvas = dialog.querySelector('canvas'), output = dialog.querySelector('output'), status = dialog.querySelector('[role=status]');
    const transform = {...data.transform}, pointers = new Map();
    let start = null, pinch = null, drawing = 0, busy = false, closed = false;
    const photoUrl=URL.createObjectURL(data.photo);
    const images=Promise.all([image(photoUrl,'遇見照片'),image(editorArtwork.url(asset + 'encounter-stamp-frame.webp'),'紀念章素材')]);
    const render = async () => {
      const id = ++drawing;
      const save=dialog.querySelector('[data-save]'); save.disabled=true;
      try { const [person,frame]=await images; if (!closed && id === drawing) { paint(canvas,person,frame,{...transform}); save.disabled=false; status.textContent=''; } }
      catch (error) { if (!closed && id === drawing) { status.textContent = error.message; save.disabled = true; } }
      output.value = `${Math.round(transform.scale * 100)}%`;
    };
    dialog.addEventListener('close', () => { closed=true; drawing++; URL.revokeObjectURL(photoUrl); editorArtwork.dispose(); dialog.remove(); }, {once:true});
    dialog.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
    dialog.addEventListener('click', async e => {
      const button = e.target.closest('button'); if (!button || busy) return;
      if (button.hasAttribute('data-cancel')) return dialog.close();
      if (button.hasAttribute('data-reset')) Object.assign(transform, {x:0,y:0,scale:1});
      if (button.hasAttribute('data-fit')) {
        try { const [person]=await images; if (closed) return; Object.assign(transform,{x:0,y:0,scale:clamp(Math.min(person.width/person.height,person.height/person.width)/Math.SQRT2,0.01,4)}); }
        catch (error) { status.textContent=error.message; return; }
      }
      if (button.hasAttribute('data-zoom')) transform.scale = clamp(transform.scale + Number(button.dataset.zoom), 0.01, 4);
      if (button.hasAttribute('data-save')) {
        busy = true; button.disabled = true;
        try { await store.saveStampTransform(selected, transform, data.revision); dialog.close(); await refresh(); }
        catch (error) { status.textContent = error.message; busy = false; button.disabled = false; }
        return;
      }
      render();
    });
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, {x:e.clientX,y:e.clientY});
      if (pointers.size === 1) start = {x:e.clientX,y:e.clientY, value:{...transform}, rect:canvas.getBoundingClientRect()};
      if (pointers.size === 2) { const [a,b] = [...pointers.values()]; pinch = {distance:Math.hypot(a.x-b.x,a.y-b.y), scale:transform.scale}; start = null; }
    });
    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId) || busy) return;
      e.preventDefault(); pointers.set(e.pointerId, {x:e.clientX,y:e.clientY});
      if (pointers.size >= 2 && pinch?.distance) { const [a,b] = [...pointers.values()]; transform.scale = clamp(pinch.scale * Math.hypot(a.x-b.x,a.y-b.y) / pinch.distance, 0.01, 4); }
      else if (pointers.size === 1 && start) { transform.x = clamp(start.value.x + (e.clientX-start.x)/start.rect.width*100, -80, 80); transform.y = clamp(start.value.y + (e.clientY-start.y)/start.rect.height*100, -80, 80); }
      render();
    });
    const end = e => { pointers.delete(e.pointerId); pinch = null; if (pointers.size === 1) { const p = [...pointers.values()][0]; start = {x:p.x,y:p.y,value:{...transform},rect:canvas.getBoundingClientRect()}; } else start = null; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    dialog.showModal(); await render();
  }
  async function output(action) {
    if (!archived) return;
    const selected = year, canvas = canvasFor();
    const outputArtwork=await window.mazuFixedAssetCodec.openYear(selected);
    try { await draw(canvas, archived.story.encounter.photo, archived.stampTransform || {x:0,y:0,scale:1},outputArtwork.url(asset+'encounter-stamp-frame.webp')); } finally { outputArtwork.dispose(); }
    const blob = await toBlob(canvas), filename = `相遇紀念章-${selected}.png`;
    if (action === 'save') {
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      return '已提出儲存圖片；可在手機設定中自行選為桌布。';
    }
    const file = new File([blob], filename, {type:'image/png'});
    if (!navigator.share || (navigator.canShare && !navigator.canShare({files:[file]}))) return '此裝置不支援分享圖片，請先儲存圖片。';
    await navigator.share({title:`${selected} 年相遇紀念章`, files:[file]}); return '已開啟系統分享。';
  }
  document.addEventListener('DOMContentLoaded', () => {
    const host = document.getElementById('stampCards'); if (!host) return;
    section = document.createElement('section'); section.className = 'annual-encounter'; section.id = 'annualEncounter'; host.after(section);
    section.addEventListener('change', e => { if (e.target.matches('[data-encounter-year]')) { year = Number(e.target.value); refresh().catch(() => {}); } });
    section.addEventListener('click', async e => {
      const button = e.target.closest('button'); if (!button || button.disabled) return;
      const status = section.querySelector('[data-encounter-status]');
      try {
        if (button.hasAttribute('data-encounter-edit')) {
          if (editorOpening || document.querySelector('dialog.encounter-dialog')) return;
          editorOpening = true;
          try { await openEditor(); } finally { editorOpening = false; }
        }
        else if (button.hasAttribute('data-encounter-share')) status.textContent = await output('share');
        else if (button.hasAttribute('data-encounter-save')) status.textContent = await output('save');
      } catch (error) { if (error.name !== 'AbortError') status.textContent = error.message || '操作未完成，資料未變更。'; }
    });
    refresh().catch(() => { section.textContent = '暫時無法讀取年度相遇紀念章。'; });
  }, {once:true});
  window.addEventListener('mazu-pilgrimage-story-changed', () => refresh().catch(() => {}));
  window.addEventListener('mazu-annual-archive-checked', () => refresh().catch(() => {}));
  window.addEventListener('pagehide', () => { renderId++; annualArtwork?.dispose(); annualArtwork=null; });
  window.addEventListener('pageshow', event => { if(event.persisted) refresh().catch(()=>{}); });
})();
