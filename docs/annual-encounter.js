(() => {
  'use strict';
  const store = window.mazuAnnualArchiveStore;
  if (!store?.editingTestGate()) return;
  const asset = './assets/pilgrimage-story/';
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const image = (src, label = '圖片') => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`無法讀取${label}，請確認資料後再試。`));
    img.src = src;
  });
  const toBlob = canvas => new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('圖片產生失敗。')), 'image/png'));
  const cute = asset + 'encounter-stamp-frame-cute.webp';
  const journeys = window.mazuJourneys;
  let current, currentFile, gallery, section, renderId = 0;
  // Only the draft is persistent. A new revision, another journey or a reload closes the preview.
  let previewRevision = null;
  const date = time => new Date(time).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'});
  const canvasFor = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    return canvas;
  };
  function paint(canvas, person, frame, transform, modern = false) {
    const c = canvas.getContext('2d');
    // The new 1254px artwork has a larger, higher opening than the original.
    const [x,y,r] = modern ? [623,620,410].map(n=>n*1024/1254) : [512,505,295];
    c.clearRect(0,0,1024,1024);
    c.save();
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.clip();
    c.fillStyle = '#f4e0c4';
    c.fillRect(x-r,y-r,2*r,2*r);
    const scale = Math.max(2*r/person.width,2*r/person.height)*transform.scale;
    const w = person.width*scale, h = person.height*scale;
    c.drawImage(person,x-w/2+transform.x*r/50,y-h/2+transform.y*r/50,w,h);
    c.restore();
    c.drawImage(frame,0,0,1024,1024);
  }

  async function draw(canvas, photo, transform, frameSource = asset+'encounter-stamp-frame.webp') {
    const url = URL.createObjectURL(photo);
    try {
      const [person,frame] = await Promise.all([image(url,'遇見照片'),image(frameSource,'紀念章素材')]);
      paint(canvas,person,frame,transform,frameSource === cute);
    } finally { URL.revokeObjectURL(url); }
  }
  window.mazuEncounterRenderer = Object.freeze({draw,drawRecord});

  async function drawRecord(canvas, record) {
    const url = record.artwork && URL.createObjectURL(record.artwork);
    try {
      await draw(canvas,record.photo,record.transform,url || (record.frame === 'legacy-v1' ? undefined : cute));
    } finally { if (url) URL.revokeObjectURL(url); }
  }

  async function output(action,file) {
    if (action === 'save') {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      return '已提出儲存圖片。';
    }
    if (!navigator.share || (navigator.canShare && !navigator.canShare({files:[file]}))) return '此裝置不支援分享圖片，請先儲存圖片。';
    await navigator.share({title:'相遇紀念章',files:[file]});
    return '已開啟系統分享。';
  }

  async function viewHistory(key) {
    const item = await journeys.readStamp(key);
    const dialog = document.createElement('dialog');
    dialog.className = 'encounter-dialog';
    dialog.innerHTML = '<h2>歷史相遇紀念章</h2><p></p><div class="encounter-controls"><button data-share>分享圖片</button><button data-download>儲存圖片</button><button data-delete>刪除紀念章</button><button data-close>關閉</button></div><p role="status"></p>';
    const free=Boolean(item.collectedAt);
    const time=item.collectedAt || item.archivedAt;
    dialog.querySelector('h2').textContent=free?'我的自由收藏':'歷史巡禮相遇章';
    dialog.querySelector('p').textContent = date(time)+(free?' 收藏':' 封存'+(item.journeyId ? '' : '・旅程待確認'));
    const canvas = canvasFor();
    await drawRecord(canvas,item);
    dialog.querySelector('p').after(canvas);
    const file = new File([await toBlob(canvas)],'相遇紀念章-'+time.slice(0,10)+'.png',{type:'image/png'});
    const status = dialog.querySelector('[role=status]');
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.addEventListener('click',async event=>{
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      if (button.hasAttribute('data-close')) return dialog.close();
      button.disabled = true;
      try {
        if (button.hasAttribute('data-delete')) {
          if (!confirm('要刪除這枚相遇紀念章嗎？') || !confirm('再次確認永久刪除這枚紀念章。其他收藏會保留。')) return;
          await journeys.deleteStamp(key);
          dialog.close();
        } else status.textContent = await output(button.hasAttribute('data-share')?'share':'save',file);
      } catch(error) {
        if (error.name !== 'AbortError') status.textContent = error.message;
      } finally { button.disabled = false; }
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  function thumbnails(body,rows) {
    body.className = 'stamp-grid';
    let stopped = false;
    const observer = new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const button = entry.target;
        observer.unobserve(button);
        journeys.readStamp(button.dataset.key).then(async item=>{
          if (stopped || !button.isConnected) return;
          const full = canvasFor();
          await drawRecord(full,item);
          const thumb = button.querySelector('canvas');
          thumb.getContext('2d').drawImage(full,0,0,160,160);
        }).catch(()=>{button.querySelector('canvas').replaceWith('無法讀取');});
      }
    },{rootMargin:'80px'});
    for (const item of rows) {
      const button = document.createElement('button');
      button.dataset.key = item.key;
      const thumb = document.createElement('canvas');
      thumb.width = thumb.height = 160;
      button.append(thumb,date(item.collectedAt || item.archivedAt));
      button.addEventListener('click',async ()=>{
        button.disabled = true;
        try { await viewHistory(item.key); }
        catch(error) { section.querySelector('[role=status]').textContent = error.message; }
        finally { button.disabled = false; }
      });
      body.append(button);
      observer.observe(button);
    }
    return ()=>{stopped=true;observer.disconnect();};
  }

  async function refresh() {
    if (!section) return;
    const token = ++renderId;
    const status = section.querySelector('[role=status]');
    const host = section.querySelector('[data-encounter-image]');
    const state = section.querySelector('[data-encounter-state]');
    const controls = section.querySelectorAll('.encounter-controls button');
    controls.forEach(button=>button.disabled=true);
    currentFile = null;
    try {
      const data = await journeys.currentStamp();
      const [history,free] = await Promise.all([journeys.stampHistory(),journeys.freeStamps()]);
      if (token !== renderId) return;
      current = data;
      status.textContent = '';
      section.querySelector('[data-retry]').hidden = true;
      for (const [selector,items,title] of [
        ['[data-free-stamps]',free,'我的自由收藏'],
        ['[data-journey-stamps]',history,'歷史巡禮相遇章']
      ]) {
        const years = new Set(items.map(row=>row.year).filter(Boolean));
        window.mazuCollection(gallery.querySelector(selector),items,{
          title,summary:items.length+' 枚・'+years.size+' 年度',
          unit:'枚',empty:'尚無紀念章。',render:thumbnails
        });
      }
      host.replaceChildren();
      const ready = data.enabled && Boolean(data.photo);
      const preview = ready && previewRevision === data.revision;
      if (!preview) previewRevision = null;
      state.textContent = preview ? '本次相遇紀念章' : ready ? '照片已備妥・等待封存' : '等待下一次相遇';
      const toggle = section.querySelector('[data-preview-stamp]');
      toggle.hidden = !ready;
      toggle.disabled = !ready;
      toggle.textContent = preview ? '收合彩色預覽，恢復灰色' : '預覽彩色紀念章';
      toggle.setAttribute('aria-expanded',String(preview));
      section.querySelector('[data-use-home]').hidden = data.enabled;
      section.querySelector('[data-use-home]').disabled = !data.photo;
      section.querySelector('[data-new-photo]').disabled = false;
      section.querySelector('[data-new-photo]').textContent = data.enabled ? '更換照片' : '選擇新的遇見照片';
      for (const button of section.querySelectorAll('[data-active]')) button.hidden = !preview;
      if (!preview) {
        const locked = document.createElement('img');
        locked.src = cute;
        locked.alt = '灰色相遇紀念章';
        locked.className = 'stamp-locked';
        host.append(locked);
        return;
      }
      const canvas = canvasFor();
      try { await drawRecord(canvas,data); }
      catch {
        const fresh = await journeys.currentStamp();
        if (fresh.revision !== data.revision || fresh.homeRevision !== data.homeRevision) return refresh();
        await drawRecord(canvas,fresh);
      }
      const file = new File([await toBlob(canvas)],'相遇紀念章.png',{type:'image/png'});
      if (token !== renderId) return;
      currentFile = file;
      host.replaceChildren(canvas);
      section.querySelectorAll('[data-active]').forEach(button=>button.disabled=false);
      status.textContent = '';
    } catch(error) {
      if (token !== renderId) return;
      previewRevision = null;
      status.textContent = error.message;
      section.querySelector('[data-retry]').hidden = false;
      section.querySelector('[data-retry]').disabled = false;
    }
  }

  async function openEditor(data, replacement) {
    const photo = replacement || data.photo;
    if (!photo) throw Error('請先選擇照片。');
    const dialog = document.createElement('dialog'); dialog.className = 'encounter-dialog';
    dialog.innerHTML = '<h2>調整相遇章照片</h2><p>使用遇見照片；拖曳或雙指縮放，首頁構圖不會改變。</p><canvas width="1024" height="1024" aria-label="圓形照片裁切預覽"></canvas><div class="encounter-controls"><button type="button" data-zoom="-0.1">縮小</button><output>100%</output><button type="button" data-zoom="0.1">放大</button><button type="button" data-fit>適合相框</button><button type="button" data-reset>恢復預設</button></div><div class="encounter-controls"><button type="button" data-save>儲存照片與構圖</button><button type="button" data-cancel>取消</button></div><p role="status"></p>';
    document.body.append(dialog);
    const canvas = dialog.querySelector('canvas'), output = dialog.querySelector('output'), status = dialog.querySelector('[role=status]');
    const transform = replacement ? {x:0,y:0,scale:1} : {...data.transform}, pointers = new Map();
    let start = null, pinch = null, drawing = 0, busy = false, closed = false;
    let photoUrl = URL.createObjectURL(photo);
    const loadPhoto = async () => {
      try { return await image(photoUrl,'遇見照片'); }
      catch (error) {
        if (closed || replacement) throw error;
        const fresh = await journeys.currentStamp();
        if (closed || fresh.revision !== data.revision || fresh.homeRevision !== data.homeRevision) throw error;
        URL.revokeObjectURL(photoUrl);
        photoUrl = URL.createObjectURL(fresh.photo);
        return image(photoUrl,'遇見照片');
      }
    };
    const images=Promise.all([loadPhoto(),image(cute,'紀念章素材')]);
    const render = async () => {
      const id = ++drawing;
      const save=dialog.querySelector('[data-save]'); save.disabled=true;
      try { const [person,frame]=await images; if (!closed && id === drawing) { paint(canvas,person,frame,{...transform},true); save.disabled=false; status.textContent=''; } }
      catch (error) { if (!closed && id === drawing) { status.textContent = error.message; save.disabled = true; } }
      output.value = `${Math.round(transform.scale * 100)}%`;
    };
    dialog.addEventListener('close', () => { closed=true; drawing++; URL.revokeObjectURL(photoUrl); dialog.remove(); }, {once:true});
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
        try { await journeys.saveStamp(data,transform,replacement); dialog.close(); }
        catch (error) { status.textContent = error.message; window.dispatchEvent(new Event('mazu-photo-protection-changed')); busy = false; button.disabled = false; }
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

  document.addEventListener('DOMContentLoaded',()=>{
    const host = document.getElementById('stampCards');
    if (!host) return;
    section = document.createElement('section');
    section.className = 'annual-encounter';
    section.id = 'annualEncounter';
    section.innerHTML = '<h3>第36枚・相遇紀念章</h3><div data-encounter-image></div><p data-encounter-state></p><div class="encounter-controls"><button data-use-home>使用首頁遇見照片</button><button data-new-photo>選擇新的遇見照片</button><input type="file" accept="image/*" hidden aria-label="選擇遇見照片"><button data-preview-stamp hidden aria-expanded="false">預覽彩色紀念章</button><button data-encounter-edit data-active hidden>調整圓形照片構圖</button><button data-collect-stamp data-active hidden>收藏此紀念章</button><button data-encounter-share data-active hidden>分享圖片</button><button data-encounter-save data-active hidden>儲存至手機</button><button data-retry hidden>重新載入</button></div><p role="status" data-encounter-status></p><div data-stamp-history><h3>歷年相遇紀念章收藏館</h3><div data-free-stamps></div><div data-journey-stamps></div></div>';
    host.after(section);
    gallery = section.querySelector('[data-stamp-history]');
    const input = section.querySelector('input');
    const status = section.querySelector('[role=status]');
    let selected, busy = false;
    input.addEventListener('change',async ()=>{
      const file = input.files[0];
      const expected = selected || current;
      selected = null;
      input.value = '';
      if (!file || busy) return;
      busy = true;
      try {
        const photo = await window.mazuPilgrimage.preparePhoto(file);
        await openEditor(expected,photo);
      } catch(error) { status.textContent = error.message; }
      finally { busy = false; }
    });
    section.addEventListener('click',async event=>{
      const button = event.target.closest('button');
      if (!button || button.disabled || busy || gallery.contains(button)) return;
      busy = true;
      try {
        if (button.hasAttribute('data-retry')) await refresh();
        else if (button.hasAttribute('data-preview-stamp')) {
          previewRevision = previewRevision === current.revision ? null : current.revision;
          await refresh();
        }
        else if (button.hasAttribute('data-new-photo')) { selected=current; input.click(); }
        else if (button.hasAttribute('data-use-home')) await journeys.saveStamp(current,current.transform);
        else if (button.hasAttribute('data-encounter-edit')) await openEditor(current);
        else if (button.hasAttribute('data-collect-stamp') && currentFile) {
          button.disabled=true;
          await journeys.collectStamp(current);
          await refresh();
          status.textContent='已加入我的自由收藏。';
        }
        else if (currentFile) status.textContent = await output(button.hasAttribute('data-encounter-share')?'share':'save',currentFile);
      } catch(error) {
        if (error.name !== 'AbortError') status.textContent = error.message;
      } finally {
        if (button.hasAttribute('data-collect-stamp') && currentFile) button.disabled=false;
        busy = false;
      }
    });
    refresh();
  },{once:true});
  window.addEventListener('mazu-pilgrimage-ready', refresh);
  window.addEventListener('mazu-encounter-changed',refresh);
  window.addEventListener('mazu-photo-reload',refresh);
  window.addEventListener('mazu-pilgrimage-story-changed',event=>{ if(event.detail?.restored) refresh(); });
  window.addEventListener('pagehide',()=>{previewRevision=null;});
  window.addEventListener('pageshow',event=>{if(event.persisted) refresh();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh();});
})();
