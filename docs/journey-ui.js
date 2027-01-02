(() => {
  window.mazuCollection = function mountCollection(host, items, {title, summary, unit, empty, render}) {
    const previous = host.querySelector('.collection-fold');
    const openYear = previous?.querySelector('details[open]')?.dataset.year;
    const root = document.createElement('details');
    root.className = 'collection-fold';
    root.open = Boolean(previous?.open);
    const heading = document.createElement('summary');
    heading.textContent = title + '　' + summary;
    root.append(heading);
    const groups = new Map();
    for (const item of items) {
      const year = Number.isInteger(item.year) && item.year >= 1900 && item.year <= 9999 ? item.year : 0;
      if (!groups.has(year)) groups.set(year, []);
      groups.get(year).push(item);
    }
    if (!groups.size) {
      const message = document.createElement('p');
      message.textContent = empty;
      root.append(message);
    }
    for (const year of [...groups.keys()].sort((a,b)=>b-a)) {
      const group = document.createElement('details');
      group.dataset.year = String(year);
      const label = document.createElement('summary');
      const rows = groups.get(year);
      label.textContent = (year ? year + ' 年' : '年度待確認') + '・' + rows.length + unit;
      const body = document.createElement('div');
      group.append(label,body);
      root.append(group);
      let dispose;
      const update = () => {
        if (group.open && root.open) {
          for (const other of root.querySelectorAll('details[open]')) {
            if (other !== group) other.open = false;
          }
          if (!dispose) dispose = render(body,rows) || (()=>{});
        } else {
          dispose?.();
          dispose = null;
          body.replaceChildren();
        }
      };
      group.addEventListener('toggle',update);
      root.addEventListener('toggle',update);
      if (openYear === String(year)) group.open = true;
    }
    if (previous) previous.open = false;
    host.replaceChildren(root);
  };

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
  let state = { journey: null, temples: [], records: new Map() }, importPreview = null, importReading = false;
  window.mazuJourneyUIBusy = () => Boolean(backup.busy || importReading || importBackup.busy);
  // Keep the journey controls styled even when an older cached HTML shell omitted its stylesheet link.
  if (![...document.styleSheets].some(sheet => sheet.href && sheet.href.endsWith('/journey.css'))) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = './journey.css';
    document.head.append(stylesheet);
  }
  if (![...document.styleSheets].some(sheet => sheet.href && sheet.href.endsWith('/backup.css'))) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = './backup.css';
    document.head.append(stylesheet);
  }
  const valid = visit => Boolean(visit?.verified && !visit.deleted);
  const date = value => value ? new Date(value).toLocaleDateString('zh-TW') : '—';
  const dialog = () => { let d = document.getElementById('journeyModal'); if (!d) { d = document.createElement('dialog'); d.id = 'journeyModal'; d.className = 'sheet info-sheet'; d.addEventListener('cancel',event=>{if(importBackup.busy)event.preventDefault()}); document.body.append(d); } return d; };
  const currentProgress = journey => { const count = journey.templeSnapshot.filter(t => valid(state.records.get(t.id))).length; return { count, total: journey.targetCount, percent: journey.targetCount ? Math.round(count / journey.targetCount * 100) : 0 }; };
  const visitsFor = async journey => (await window.mazuJourneys.visits(journey.id));
  const title = journey => journey.name === `${journey.year} 年巡禮` ? `${journey.year} 年巡禮` : `${journey.year || '年度待確認'}・${journey.name}`;
  async function historyCard(journey) { const visits = await visitsFor(journey); const count = journey.templeSnapshot.filter(t => valid(visits.find(v => v.id === t.id))).length; const percent = journey.targetCount ? Math.round(count / journey.targetCount * 100) : 0; const complete = count === journey.targetCount && journey.targetCount > 0; return `<article class="journey-card"><div class="journey-card-head"><div><h4>${esc(title(journey))}</h4><p>${esc(journey.status === 'archived' ? '已封存歷史旅程' : '進行中')}</p></div><span class="journey-status ${complete ? 'complete' : ''}">${complete ? '已完成' : '未完成'}</span></div><dl><div><dt>開始</dt><dd>${date(journey.firstCheckinAt || journey.createdAt)}</dd></div><div><dt>封存</dt><dd>${date(journey.archivedAt)}</dd></div><div><dt>印章</dt><dd>${count}／${journey.targetCount}</dd></div><div><dt>證書</dt><dd>${journey.certificate ? '已取得' : '未取得'}</dd></div></dl><div class="journey-progress"><span style="width:${percent}%"></span></div><p class="journey-percent">收藏進度 ${percent}%</p><div class="journey-actions"><button type="button" class="journey-button" data-view-journey="${esc(journey.id)}">📖 查看歷史護照</button><button type="button" class="journey-button danger" data-delete-journey="${esc(journey.id)}">🗑️ 刪除歷史旅程</button></div></article>`; }
  async function render() { const host = document.getElementById('passportDetails'); if (!host || !state.journey) return; let box = document.getElementById('journeyPanel'); if (!box) { box = document.createElement('section'); box.id = 'journeyPanel'; host.after(box); } const journeys = await window.mazuJourneys.list(); const viewed = state.journey; const activeJourney = journeys.find(j => j.status === 'active'); const p = currentProgress(viewed); const history = journeys.filter(j => j.status === 'archived'); const cards = await Promise.all(history.map(historyCard)); const completed = history.filter(j => j.completedAt).length; const action = viewed.status === 'active' ? '<details class="journey-passport-management"><summary>巡禮護照管理</summary><p>開啟新護照會封存目前護照；這與定位巡禮的開始、結束及年度紀念冊封存不同。</p><button type="button" class="journey-button" data-archive-journey>開啟新巡禮護照</button></details>' : (activeJourney ? `<button type="button" class="journey-button" data-view-journey="${esc(activeJourney.id)}">↩️ 回到目前進行中的巡禮</button>` : '<p class="muted">此為已封存的唯讀歷史護照。</p>'); const existingBackup = document.querySelector('#guideBackupHost .journey-backup-card'); box.innerHTML = `<section class="journey-current card"><h3 class="collection-heading"><span>${viewed.status === 'active' ? '本次巡禮' : '查看歷史護照'}</span><button type="button" class="collection-info" data-info="currentJourney" aria-label="本次巡禮說明">ⓘ</button></h3><p class="journey-current-name">${esc(title(viewed))}</p><p class="muted">有效印章 ${p.count}／${p.total}（${p.percent}%）</p>${action}</section><section class="journey-history"><h3 class="collection-heading"><span>歷史巡禮護照</span><button type="button" class="collection-info" data-info="journeyHistory" aria-label="歷史巡禮護照說明">ⓘ</button></h3><div data-passport-history></div></section><section class="journey-backup-card"><p>朝聖紀念備份包含相遇紀念章、年度照片、巡禮紀錄及心得；一般宮廟打卡照片不納入備份，原照片仍保留在本機。</p><div class="backup-actions"><button type="button" class="backup-action backup-download" data-backup-all><span aria-hidden="true">⬇</span><strong>朝聖紀念備份</strong><small>保存巡禮紀錄與年度故事</small></button><label class="backup-action backup-restore"><span aria-hidden="true">⬆</span><strong>備份資料還原</strong><small>取回已備份的紀錄</small><input type="file" accept="application/json" data-import-backup aria-label="備份資料還原"></label></div><p id="backupResult" class="backup-result" role="status" aria-live="polite"></p></section>`; window.mazuCollection(box.querySelector('[data-passport-history]'),history.map((item,i)=>({year:item.year,card:cards[i]})),{
    title:'歷史護照',summary:'已完成 '+completed+' 本・共 '+history.length+' 本',unit:'本',empty:'尚無歷年巡禮',
    render(body,rows){body.className='journey-cards';body.innerHTML=rows.map(row=>row.card).join('');}
  }); if (existingBackup) box.querySelector('.journey-backup-card')?.remove(); }
  async function archivePrompt() {
    const current = state.journey;
    const home=await window.mazuJourneys.getHomeStory();
    if (current.id!==state.journey?.id) return;
    const p = currentProgress(state.journey); const d = dialog(); d.innerHTML = `<h2>開啟新巡禮護照</h2><div class="info-body"><p>本次已收藏 ${p.count}／${p.total} 枚。已啟用的相遇紀念章將收入收藏館。新旅程的相遇章會恢復灰色，首頁照片仍保留。</p><label>新旅程年度<input id="newJourneyYear" type="number" min="2000" max="2100" value="${new Date().getFullYear()}"></label><label>新旅程名稱<input id="newJourneyName" maxlength="40" value="${new Date().getFullYear()} 年巡禮"></label></div><button type="button" class="journey-button primary" data-confirm-archive>封存目前護照並建立新護照</button><button type="button" class="secondary" data-close-journey>取消</button>`; d.dataset.homeRevision=home?.revision || '';
    d.dataset.archiveJourney=current.id;
    const box=d.querySelector('.info-body');
    const yearLabel=document.createElement('label'), archiveYear=document.createElement('input');
    archiveYear.type='number'; archiveYear.min='1900'; archiveYear.max='9999'; archiveYear.id='archiveStoryYear';
    archiveYear.placeholder='留空表示年度待確認';
    archiveYear.value=current.name==='既有巡禮（年度待確認）' ? '' : current.year ?? '';
    yearLabel.append('確認本次巡禮年度',archiveYear);
    box.prepend(yearLabel);
    const urls=[];
    d.addEventListener('close',()=>urls.forEach(url=>URL.revokeObjectURL(url)),{once:true});
    for (const side of ['departure','encounter']) {
      if (!home?.[side]?.photo) continue;
      const label=document.createElement('label'), input=document.createElement('input');
      input.type='checkbox'; input.value=side; input.dataset.storyPhoto='';
      label.append(input,'本次旅程使用首頁'+(side==='departure'?'啟程':'遇見')+'照片與心得');
      const img=document.createElement('img');
      img.alt=side==='departure'?'首頁啟程照片':'首頁遇見照片';
      img.className='story-archive-choice';
      const url=URL.createObjectURL(home[side].photo);
      urls.push(url); img.src=url;
      label.append(img); box.append(label);
    }
    d.showModal(); }
  async function archive() {
    const d=dialog();
    const current=state.journey;
    if (d.dataset.archiveJourney!==current?.id) throw Error('目前旅程已變更。');
    const yearInput=d.querySelector('#newJourneyYear');
    const archivedYear=d.querySelector('#archiveStoryYear');
    const name=d.querySelector('#newJourneyName').value.trim();
    if (!yearInput.value || !yearInput.checkValidity() || !archivedYear.checkValidity() || !name) throw Error('請確認旅程年度及名稱。');
    const p=currentProgress(current);
    const next=await window.mazuJourneys.archiveAndCreate(current,{
      year:Number(yearInput.value),archiveYear:archivedYear.value ? Number(archivedYear.value) : null,
      name,temples:state.temples,homeRevision:d.dataset.homeRevision || null,
      storyPhotos:[...d.querySelectorAll('[data-story-photo]:checked')].map(input=>input.value),
      completedAt:p.count===p.total && p.total ? new Date().toISOString() : null
    });
    d.close();
    document.dispatchEvent(new CustomEvent('mazu-switch-journey',{detail:next}));
  }
  async function deletePrompt(id) { const journey = (await window.mazuJourneys.list()).find(j => j.id === id); if (!journey || journey.status !== 'archived') return; const visits = await visitsFor(journey); const count = journey.templeSnapshot.filter(t => valid(visits.find(v => v.id === t.id))).length; const d = dialog(); d.innerHTML = `<h2>永久刪除歷史旅程</h2><div class="info-body"><p><strong>${esc(title(journey))}</strong>｜已收藏 ${count}／${journey.targetCount} 枚</p><p>將刪除此旅程的護照、打卡紀錄、照片、心得、紀念章收藏與紀念證書。其他旅程、目前巡禮、系統設定與巡禮紀念章圖片不受影響。</p><p class="delete-warning">刪除後無法直接復原，建議先建立旅程備份。</p><label>請輸入「確認刪除」<input id="deleteConfirmText" autocomplete="off"></label></div><button type="button" class="journey-button danger" data-confirm-delete disabled>永久刪除歷史旅程</button><button type="button" class="secondary" data-close-journey>取消</button>`; d.dataset.deleteJourney = journey.id; d.showModal(); }
  async function deleteJourney() { const d = dialog(); if (document.getElementById('deleteConfirmText')?.value !== '確認刪除') return; try { await window.mazuJourneys.deleteArchivedJourney(d.dataset.deleteJourney); d.close(); await render(); } catch (error) { alert(error.message || '刪除失敗，未變更任何資料。'); } }
  function importPrompt(preview, filename) {
    const d = dialog();
    const p = preview;
    const storyCount = p.backup.pilgrimageStories?.length || 0;
    const omissions=p.backup.annualData?.partialPhotoRescueOmissions||[];
    const annualSummary = [4,5,6].includes(p.backup.version) ? `<div><dt>年度快照</dt><dd>預計新增 ${p.addedArchives || 0} 筆</dd></div>` : '';
    d.innerHTML = `<h2>確認匯入備份</h2><div class="info-body"><p><strong>${esc(filename)}</strong></p><dl class="backup-summary"><div><dt>備份日期</dt><dd>${esc(p.backup.exportedAt || '未提供')}</dd></div><div><dt>備份類型</dt><dd>${omissions.length ? '部分救援備份（缺少部分照片副本）' : p.backup.type === 'journey' ? '單次旅程' : '朝聖紀念備份'}</dd></div><div><dt>格式版本</dt><dd>v${p.backup.version}</dd></div><div><dt>旅程／打卡</dt><dd>${p.backup.journeys.length}／${p.backup.visits.length}</dd></div><div><dt>照片／證書</dt><dd>${p.photoCount}／${p.backup.certificates.length}</dd></div><div><dt>朝聖故事／照片</dt><dd>${storyCount}／${p.storyPhotoCount || 0}</dd></div>${annualSummary}<div><dt>重複／衝突</dt><dd>${p.duplicates}／${p.conflicts}</dd></div><div><dt>預計新增</dt><dd>${p.addedJourneys} 旅程、${p.addedVisits} 打卡、${p.addedCertificates} 證書、${p.addedStories || 0} 個年度故事</dd></div></dl><p class="backup-safety">匯入採非破壞性合併；相同 ID 的旅程或同年度朝聖故事都不會覆蓋，亦不會清除任何現有資料。</p>${p.allowRestoreActive ? '<label class="restore-active"><input type="checkbox" id="restoreActiveJourney"> 此裝置尚無巡禮資料，恢復備份中的進行中旅程</label>' : ''}</div><button type="button" class="journey-button primary" data-confirm-import>確認匯入</button><button type="button" class="secondary" data-close-journey>取消</button>`;
    if(omissions.length){const warning=document.createElement('p');warning.className='delete-warning';warning.textContent=`這是部分救援備份，缺少 ${omissions.length} 筆無法讀取的照片保護紀錄；不能視為完整備份。請保留原裝置資料。\n${omissions.map(item=>`${item.side==='departure'?'啟程':'遇見'}：${item.key} / ${item.path}`).join('\n')}`;warning.style.whiteSpace='pre-wrap';d.querySelector('.info-body').prepend(warning)}
    const storyConflicts = (p.storyDecisions || []).filter(item => item.status === 'conflict');
    const annualConflicts = (p.annualDecisions || []).filter(item => item.status === 'conflict');
    const safety = d.querySelector('.backup-safety');
    if (safety) safety.textContent = annualConflicts.length
      ? '年度快照與草稿預設保留本機資料；只有明確選擇並再次確認後，才會以同一年度的備份完整取代。'
      : '匯入預設保留本機資料；同年度故事需由您選擇是否使用備份。確認取代前建議先備份。';
    if (storyConflicts.length) {
      const section = document.createElement('fieldset');
      section.className = 'backup-story-conflicts';
      const legend = document.createElement('legend');
      legend.textContent = '同年度故事或刪除紀錄衝突：請選擇';
      section.append(legend);
      for (const item of storyConflicts) {
        const label = document.createElement('label');
        label.textContent = `${item.year} 年${item.deleted ? '（先前已刪除）' : item.recreated ? '（已重新建立）' : ''}：`;
        const select = document.createElement('select');
        select.dataset.storyConflict = item.key;
        select.add(new Option('保留本機資料', 'keep'));
        if (item.replaceSafe) select.add(new Option('使用備份取代本機資料', 'replace'));
        else label.append('本機含備份無法保留的未知欄位，暫時只能保留本機。');
        label.append(select);
        section.append(label);
      }
      d.querySelector('.info-body').append(section);
    }
    if (annualConflicts.length) {
      const section = document.createElement('fieldset');
      section.className = 'backup-annual-conflicts';
      const legend = document.createElement('legend');
      legend.textContent = '年度快照／草稿衝突：請選擇';
      section.append(legend);
      for (const item of annualConflicts) {
        const label = document.createElement('label');
        label.textContent = `${item.year} 年${item.deleted ? '（先前已刪除）' : item.recreated ? '（已重新建立）' : ''}：`;
        const select = document.createElement('select');
        select.dataset.annualConflict = String(item.year);
        select.add(new Option('保留本機資料', 'keep'));
        if (item.replaceSafe) select.add(new Option('使用備份完整取代本機年度資料', 'replace'));
        else label.append(item.photoProtected ? '本機快照含宮廟照片，此備份未包含照片，只能保留本機。' : '本機含備份無法保留的未知欄位，暫時只能保留本機。');
        label.append(select);
        section.append(label);
      }
      d.querySelector('.info-body').append(section);
    }
    d.showModal();
  }
  async function importBackup() {
    if (!importPreview || importBackup.busy) return;
    const d = dialog();
    const omissions=importPreview.backup.annualData?.partialPhotoRescueOmissions||[];
    if(omissions.length&&!window.confirm(`這是部分救援備份，缺少 ${omissions.length} 筆無法讀取的照片保護紀錄，不能還原遺漏的副本。確定只還原已保存資料嗎？`))return;
    const restoreActive = Boolean(document.getElementById('restoreActiveJourney')?.checked);
    const replaceStoryKeys = [...d.querySelectorAll('[data-story-conflict]')].filter(item => item.value === 'replace').map(item => item.dataset.storyConflict);
    const replaceAnnualYears = [...d.querySelectorAll('[data-annual-conflict]')].filter(item => item.value === 'replace').map(item => Number(item.dataset.annualConflict));
    if ((replaceStoryKeys.length || replaceAnnualYears.length) && !window.confirm(replaceAnnualYears.length
      ? '您選擇以備份完整取代指定年度的本機快照與草稿，可能恢復先前刪除的內容。建議先完成備份。確定繼續嗎？'
      : '您選擇以備份取代指定年度的本機故事，可能恢復先前刪除的內容。建議先完成備份。確定繼續嗎？')) return;
    importBackup.busy = true;
    const confirmButton = d.querySelector('[data-confirm-import]');
    if (confirmButton) { confirmButton.disabled = true; confirmButton.textContent = '正在還原，請稍候…'; }
    try {
      const result = await window.mazuJourneys.importBackup(importPreview, { restoreActive, replaceStoryKeys, replaceAnnualYears, acceptPartialRescue:Boolean(omissions.length) });
      importPreview = null;
      d.close();
      const box = document.getElementById('backupResult');
      if (box) {
        box.textContent = `匯入完成：寫入 ${result.journeys} 本旅程、${result.visits} 筆打卡、${result.certificates} 份證書、${result.stories || 0} 個年度故事、${result.archives || 0} 筆年度快照；預覽時發現重複 ${result.duplicates} 筆、衝突 ${result.conflicts} 筆。`;
        box.className = 'backup-result valid';
      }
      await render();
    } catch (error) {
      const box = document.getElementById('backupResult');
      if (box) {
        box.textContent = `匯入失敗：${error.message || '交易已回復，未寫入部分資料。'}`;
        box.className = 'backup-result invalid';
      }
      d.close();
    } finally {
      importBackup.busy = false;
      if (confirmButton) { confirmButton.disabled = false; confirmButton.textContent = '確認匯入'; }
    }
  }
  async function backup(current) {
    if (backup.busy) return;
    backup.busy = true;
    const box = document.getElementById('backupResult');
    if (box) { box.textContent = '正在準備備份，請稍候…'; box.className = 'backup-result'; }
    document.querySelectorAll('[data-backup-all],[data-backup-current]').forEach(button => { button.disabled = true; });
    try {
      let data;try{data=await window.mazuJourneys.backup(current ? state.journey.id : null)}catch(error){if(current||error.code!=='PARTIAL_PHOTO_RESCUE_REQUIRED'||!Array.isArray(error.omissions))throw error;const details=error.omissions.map(item=>`・${item.side==='departure'?'啟程':'遇見'}：${item.key} / ${item.path}`).join('\n');if(!window.confirm(`有無法讀取的照片副本：\n${details}\n\n可建立「部分救援備份」，但不包含以上完整保護紀錄，也無法用此檔恢復這些副本。請保留原裝置資料。確定繼續？`))return;data=await window.mazuJourneys.backup(null,{approvedPhotoOmissions:error.omissions})}
      const partial=data.annualData?.partialPhotoRescueOmissions||[],quarantined=data.annualData?.quarantinedPhotos||[];
      const blob = new Blob([JSON.stringify(data)], { type:'application/json' });
      const filename = `mazu-pilgrimage-${partial.length ? 'PARTIAL-RESCUE' : current ? state.journey.id : 'backup'}-${new Date().toISOString().slice(0,10)}.json`;
      const url = URL.createObjectURL(blob), panel = document.createElement('dialog');
      panel.className = 'sheet info-sheet';
      panel.innerHTML = `<h2>${partial.length ? '部分救援備份已準備' : '備份已準備'}</h2><p>${partial.length ? `此檔缺少 ${partial.length} 筆無法讀取的照片保護紀錄，不是完整備份，請保留原裝置資料。` : quarantined.length ? `此備份包含 ${quarantined.length} 筆無法解碼的隔離副本，原始位元組仍保留。` : ''}</p><p>檔案：<strong></strong></p><p>大小：${(blob.size / 1048576).toFixed(2)} MB</p><p>${current ? '此單次旅程備份包含該旅程的打卡照片。' : '一般宮廟打卡照片不納入此備份，原照片仍保留在本機。'}</p><p>iPhone：選擇分享後可使用「儲存到檔案」，或檢查 Safari 下載項目。Android：檢查瀏覽器的下載項目或「檔案」中的下載資料夾。請自行確認檔案已保存。</p><div class="backup-actions"><a class="journey-button" data-save-backup>儲存備份</a><button type="button" class="journey-button" data-share-backup>系統分享備份</button><button type="button" class="secondary" data-close-backup>關閉</button></div><p role="status" aria-live="polite"></p>`;
      panel.querySelector('strong').textContent = filename;
      const link = panel.querySelector('[data-save-backup]'), status = panel.querySelector('[role=status]');
      link.href = url; link.download = filename;
      link.addEventListener('click', () => { status.textContent = '已提出下載，請依瀏覽器提示完成並確認檔案。'; });
      const share = panel.querySelector('[data-share-backup]');
      const file = typeof File === 'function' ? new File([blob], filename, {type:'application/json'}) : null;
      if (!file || !navigator.share || !navigator.canShare || !navigator.canShare({files:[file]})) { share.disabled = true; share.title = '此裝置不支援檔案分享，可選擇儲存備份。'; }
      share.addEventListener('click', async () => { share.disabled = true; try { await navigator.share({title:'媽祖智慧打卡備份',files:[file]}); status.textContent = '分享視窗已結束，請至選擇的位置確認檔案。'; } catch (error) { status.textContent = error.name === 'AbortError' ? '已取消分享；備份仍可儲存。' : '系統分享未完成，請改用儲存備份。'; } finally { share.disabled = false; } });
      panel.querySelector('[data-close-backup]').addEventListener('click', () => panel.close());
      panel.addEventListener('close', () => { panel.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }, {once:true});
      document.body.append(panel); panel.showModal();
      if (box) box.textContent = partial.length ? '部分救援備份已準備；缺少無法讀取的照片副本，請確認檔案並保留原裝置。' : '備份已準備，請選擇儲存或分享並確認檔案。';
    } catch (error) {
      if (box) { box.textContent = `備份未完成：${error.message || '請確認資料與儲存空間後再試。'}`; box.className = 'backup-result invalid'; }
    } finally { backup.busy = false; document.querySelectorAll('[data-backup-all],[data-backup-current]').forEach(button => { button.disabled = false; }); }
  }
  async function setupAnnualManagement() {
    const store = window.mazuAnnualArchiveStore, host = document.getElementById('guideBackupHost');
    if (!host || !store?.editingTestGate() || document.getElementById('annualAlbumManagement')) return;
    const section = document.createElement('section');
    section.className = 'service-section'; section.id = 'annualAlbumManagement';
    section.innerHTML = '<h3>🗂️ 年度巡禮紀念冊管理</h3><div class="annual-management-group"><h4>刪除年度紀念冊</h4><p class="muted">選擇年度並確認後，才會刪除該年度紀念冊。</p><label for="annualAlbumYear">選擇年度</label><select id="annualAlbumYear" aria-label="選擇年度紀念冊"></select><button type="button" class="journey-button" data-album-delete>刪除指定年度紀念冊</button><p data-album-empty hidden>目前沒有可管理的年度紀念冊。</p><button type="button" class="journey-button" data-album-recreate hidden>重新建立今年的年度紀念冊</button></div><p role="status" aria-live="polite" data-album-result></p>';
    host.closest('.service-section').after(section);
    const select = section.querySelector('#annualAlbumYear'), action = section.querySelector('[data-album-delete]');
    const recreate = section.querySelector('[data-album-recreate]'), message = section.querySelector('[data-album-result]');
    const uncertainBox=document.createElement('div');
    uncertainBox.className='annual-management-group';
    uncertainBox.innerHTML='<h4>待確認年度的打卡</h4><p data-uncertain-empty>目前沒有待確認年度的打卡</p><div data-uncertain-fields hidden><p>原始時間與照片會保留；選擇打卡並確認其所屬年度。</p><label>選擇打卡<select data-uncertain-visit></select></label><label>所屬年度<input data-uncertain-year inputmode="numeric" maxlength="4" placeholder="請輸入四位數年度"></label><button type="button" class="journey-button" data-uncertain-confirm>確認打卡年度</button></div>';
    section.append(uncertainBox);
    const uncertainSelect=uncertainBox.querySelector('[data-uncertain-visit]'), uncertainYear=uncertainBox.querySelector('[data-uncertain-year]'), uncertainButton=uncertainBox.querySelector('[data-uncertain-confirm]');
    async function refresh() {
      const database = await window.mazuJourneys.open();
      const [rows,visitRows] = await new Promise((resolve, reject) => { const transaction = database.transaction(['journeyMeta','journeyVisits']), req = transaction.objectStore('journeyMeta').getAll(), vr=transaction.objectStore('journeyVisits').getAll(); transaction.oncomplete=()=>resolve([req.result,vr.result]); transaction.onabort=()=>reject(transaction.error); });
      const years = [...new Set(rows.filter(row => row?.kind === 'story-book' || row?.kind === 'annual-archive' || row?.kind === 'pilgrimage-story' && !(row.systemBlank === true && row.departure === null && row.encounter === null && Object.keys(row).every(key => ['key','kind','schemaVersion','year','createdAt','updatedAt','departure','encounter','systemBlank','revision'].includes(key)))).map(row => row.year).filter(Number.isInteger))].filter(year => !rows.some(row => row.key === `annual-deleted:${year}`)).sort((a,b) => b-a);
      select.replaceChildren(...years.map(year => new Option(`${year} 年`, String(year))));
      select.disabled = !years.length; action.disabled = !years.length;
      section.querySelector('[data-album-empty]').hidden = Boolean(years.length);
      const currentYear=window.mazuJourneys.taiwanYear(), marker=rows.find(row=>row.key===`annual-deleted:${currentYear}`);
      const clock=rows.find(row=>row.key==='annual-archive-clock'), history=rows.find(row=>row.key===`annual-recreated:${currentYear}`);
      const known=(row,keys)=>row && Object.keys(row).every(key=>keys.includes(key));
      const validDate=value=>typeof value==='string' && Number.isFinite(Date.parse(value));
      const markerOK=known(marker,['key','kind','schemaVersion','year','deletedAt']) && marker.kind==='annual-deleted' && marker.schemaVersion===1 && marker.year===currentYear && validDate(marker.deletedAt);
      const historyOK=!history || known(history,['key','kind','schemaVersion','year','deletedAt','recreatedAt']) && history.kind==='annual-recreated' && history.schemaVersion===1 && history.year===currentYear && validDate(history.deletedAt) && validDate(history.recreatedAt);
      recreate.hidden=!(markerOK && historyOK && (!clock || clock.highestYear===currentYear) && !rows.some(row=>row.key===`pilgrimage-story:${currentYear}` || row.key===`annual-archive:${currentYear}`));
      const pending=visitRows.filter(row=>row?.annualTimeUncertain===true && row.verified===true && !row.deleted);
      const selectedVisit=uncertainSelect.value;
      uncertainSelect.replaceChildren(...pending.map(row=>new Option(`${row.templeId||row.id}・${row.time||'原始時間未提供'}`,row.key)));
      if (pending.some(row=>row.key===selectedVisit)) uncertainSelect.value=selectedVisit;
      uncertainSelect.disabled=uncertainButton.disabled=!pending.length;
      uncertainBox.querySelector('[data-uncertain-empty]').hidden=Boolean(pending.length);
      uncertainBox.querySelector('[data-uncertain-fields]').hidden=!pending.length;
    }
    action.addEventListener('click', async () => {
      const year = Number(select.value);
      if (!Number.isInteger(year) || action.disabled) return;
      action.disabled = true;
      try {
        const book=await window.mazuJourneys.getStoryBook(year);
        if (book) {
          if (confirm('刪除 '+year+' 年故事紀念冊？歷史旅程與相遇章會保留。') && confirm('再次確認刪除年度故事紀念冊。')) {
            await window.mazuJourneys.deleteStoryBook(year,book.revision);
            message.textContent='年度故事紀念冊已刪除。';
            await refresh();
          }
          return;
        }
        const preview = await store.inspectDeletion(year), d = dialog();
        d.innerHTML = `<h2>刪除 ${year} 年紀念冊</h2><div class="info-body"><p>將刪除此年度的草稿、封存快照、年度照片、裁切與心得；刪除後無法直接復原。</p><p>原始宮廟打卡、照片、心得及正式紀念章會保留。建議先建立朝聖紀念備份。</p><button type="button" class="journey-button" data-album-backup>朝聖紀念備份</button></div><button type="button" class="journey-button" data-album-next>繼續刪除</button><button type="button" class="secondary" data-album-cancel>取消</button>`;
        const handle = async event => {
          const button = event.target.closest('button'); if (!button) return;
          if (button.hasAttribute('data-album-cancel')) { d.close(); return; }
          if (button.hasAttribute('data-album-backup')) { await backup(false); return; }
          if (button.hasAttribute('data-album-next')) {
            d.innerHTML = `<h2>確認刪除 ${year} 年</h2><div class="info-body"><p>請輸入四位數年度 ${year}，以確認永久刪除。</p><label>年度<input inputmode="numeric" autocomplete="off" maxlength="4" data-album-confirm-year></label></div><button type="button" class="journey-button danger" data-album-confirm disabled>永久刪除此年度紀念冊</button><button type="button" class="secondary" data-album-cancel>取消</button>`;
            d.querySelector('[data-album-confirm-year]').addEventListener('input', event => { d.querySelector('[data-album-confirm]').disabled = event.target.value !== String(year); });
            return;
          }
          if (button.hasAttribute('data-album-confirm') && !button.disabled && d.querySelector('[data-album-confirm-year]')?.value === String(year)) {
            button.disabled = true;
            try { await store.deleteYear(preview, { confirmedYear:String(year) }); d.close(); message.textContent = `${year} 年紀念冊已刪除；原始打卡資料保留。`; await refresh(); }
            catch (error) { d.close(); message.textContent = `刪除失敗，資料仍保留：${error.message}`; await refresh(); }
          }
        };
        d.addEventListener('click', handle);
        d.addEventListener('close', () => { d.removeEventListener('click', handle); d.replaceChildren(); action.disabled = !select.options.length; }, { once:true });
        d.showModal();
      } catch (error) { message.textContent = `無法刪除：${error.message}`; await refresh(); }
    });
    recreate.addEventListener('click', async () => {
      if (!window.confirm('確定重新建立今年的空白年度紀念冊？不會自動恢復已刪除的照片、心得或快照。')) return;
      recreate.disabled = true;
      try { await store.recreateCurrentYear({ confirmed:true }); message.textContent = '已重新建立空白年度紀念冊。'; await refresh(); }
      catch (error) { message.textContent = `重新建立失敗，刪除狀態仍保留：${error.message}`; }
      finally { recreate.disabled = false; }
    });
    uncertainButton.addEventListener('click',async()=>{
      const key=uncertainSelect.value, year=Number(uncertainYear.value);
      if (!key || !/^\d{4}$/.test(uncertainYear.value)) { message.textContent='請輸入四位數年度。'; return; }
      uncertainButton.disabled=true;
      try {
        const preview=await store.inspectVisitYear(key,year);
        if (!window.confirm(`確定將這筆打卡歸屬於 ${year} 年？原始打卡時間、照片與心得會保留。`)) return;
        await store.confirmVisitYear(preview);uncertainYear.value='';message.textContent='已確認打卡年度，原始紀錄保留。';
      } catch(error) { message.textContent=`無法確認年度：${error.message}`; }
      finally { await refresh(); }
    });
    await refresh();
    window.addEventListener('mazu-pilgrimage-story-changed', () => { refresh().catch(() => {}); });
    window.addEventListener('mazu-panel-change', event => { if (event.detail?.id === 'guide') refresh().catch(() => {}); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { setupAnnualManagement().catch(() => {}); }, { once:true });
  else setupAnnualManagement().catch(() => {});
  document.addEventListener('mazu-render', e => { state = e.detail; render(); });
  document.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-archive-journey')) archivePrompt().catch(error=>alert(error.message)); if (b.hasAttribute('data-confirm-archive')) {
    b.disabled = true;
    try { await archive(); }
    catch (error) { alert(error.message || '封存失敗，請重新確認。'); }
    finally { b.disabled = false; }
  } if (b.hasAttribute('data-close-journey') && !importBackup.busy) dialog().close(); if (b.hasAttribute('data-confirm-delete')) deleteJourney(); if (b.hasAttribute('data-confirm-import')) importBackup(); if (b.dataset.deleteJourney) deletePrompt(b.dataset.deleteJourney); if (b.dataset.viewJourney) { const journey = (await window.mazuJourneys.list()).find(x => x.id === b.dataset.viewJourney); if (journey) document.dispatchEvent(new CustomEvent('mazu-switch-journey', { detail: journey })); } if (b.hasAttribute('data-backup-all')) backup(false); if (b.hasAttribute('data-backup-current')) backup(true); });
  document.addEventListener('input', e => { if (e.target.id === 'deleteConfirmText') { const button = document.querySelector('[data-confirm-delete]'); if (button) button.disabled = e.target.value !== '確認刪除'; } });
  document.addEventListener('change', async e => { const input = e.target.closest('[data-import-backup]'); if (!input?.files[0] || importReading || importBackup.busy) return; const result = document.getElementById('backupResult'), file = input.files[0]; importReading=true; input.disabled=true; importPreview=null; if(result){result.textContent='正在讀取並檢查備份，請稍候…';result.className='backup-result';} try { const text=typeof file.text==='function' ? await file.text() : await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error || new Error('備份檔案讀取失敗。'));reader.readAsText(file)}); importPreview = await window.mazuJourneys.inspectBackup(JSON.parse(text)); result.textContent = `已選取：${file.name}。格式驗證完成，請確認匯入範圍。`; result.className = 'backup-result valid'; importPrompt(importPreview, file.name); } catch (error) { importPreview = null; if(result){result.textContent = `已選取：${file.name}。備份檔損毀、格式不相容或無法安全還原：${error.message || '請確認備份內容。'} 未匯入資料。`; result.className = 'backup-result invalid';} } finally {importReading=false;input.disabled=false;input.value='';} });
})();
