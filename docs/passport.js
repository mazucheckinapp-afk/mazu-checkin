(() => {
  'use strict';

  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = './passport.css';
  document.head.append(stylesheet);
  const coverStylesheet = document.createElement('link');
  coverStylesheet.rel = 'stylesheet';
  coverStylesheet.href = './passport-cover.css';
  document.head.append(coverStylesheet);
  const imageCoverStylesheet = document.createElement('link');
  imageCoverStylesheet.rel = 'stylesheet';
  imageCoverStylesheet.href = './passport-cover-image.css';
  document.head.append(imageCoverStylesheet);

  const PLACEHOLDER = './images/stamps/placeholder.svg';
  const preferencesKey = 'mazu_passport_feedback_v1';
  const nameKey = 'mazu_passport_name_v1';
  const state = { temples: [], records: new Map(), filter: 'all', manifest: { stamps: {} } };

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const date = value => {
    if (!value) return '—';
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) ? parsed.toLocaleDateString('zh-TW') : String(value);
  };
  const validVisit = visit => Boolean(visit?.verified && !visit.deleted);
  let personalValues=null;
  async function refreshPersonal(){ try { personalValues=await window.mazuJourneys.getPersonalSettings(); render(); } catch { /* Keep legacy values available; do not overwrite them. */ } }
  const personalValue = key => personalValues ? (personalValues[key] ?? null) : localStorage.getItem(key);
  const preferences = () => {
    try { return { sound:false, vibration:false, ...JSON.parse(personalValue(preferencesKey) || '{}') }; }
    catch { return {sound:false,vibration:false}; }
  };
  const savePreferences = async next => { const expected=personalValue(preferencesKey); await window.mazuJourneys.setPersonalSetting(preferencesKey, JSON.stringify(next),expected); await refreshPersonal(); };
  window.addEventListener('mazu-personal-settings-changed',refreshPersonal);
  if(window.mazuJourneys) refreshPersonal();

  function assetFor(id) {
    return state.manifest.stamps?.[id]?.asset || PLACEHOLDER;
  }
  function assetStatusFor(id) {
    return state.manifest.stamps?.[id]?.status || 'fallback';
  }

  function validTemples() {
    return state.temples.filter(temple => validVisit(state.records.get(temple.id)));
  }

  function render() {
    const host = document.getElementById('stampCards');
    if (!host || !state.temples.length) return;
    const stamped = validTemples();
    const dateValues = stamped.map(t => state.records.get(t.id).time).filter(Boolean).sort();
    const first = dateValues[0];
    const last = dateValues[dateValues.length - 1];
    let summary = document.getElementById('passportSummary');
    if (!summary) {
      summary = document.createElement('div');
      summary.id = 'passportSummary';
      document.getElementById('experienceCollection').before(summary);
    }
    const settings = preferences();
    const percentage = state.temples.length ? Math.round(stamped.length / state.temples.length * 100) : 0;
    summary.innerHTML = `<section class="passport-zone passport-zone-cover passport-cover-image" aria-label="媽祖智慧打卡數位巡禮護照封面"><img src="./images/passport-cover-mazu-q.webp" alt="媽祖智慧打卡數位巡禮護照封面"></section><section class="passport-zone passport-zone-identity"><p class="journey-cover-meta">${escapeHtml(state.journey?.year || '年度待確認')}｜${escapeHtml(state.journey?.name || '既有巡禮')}<br><small>旅程編號：${escapeHtml(state.journey?.id || '—')}</small></p></section><section class="passport-zone passport-zone-stats"><div class="passport-stats"><div class="passport-stat"><b>${stamped.length}</b><small>已收藏</small></div><div class="passport-stat"><b>${state.temples.length - stamped.length}</b><small>尚未收藏</small></div><div class="passport-stat"><b>${percentage}%</b><small>完成進度</small></div></div></section><section class="passport-zone passport-zone-progress"><div class="passport-progress" role="progressbar" aria-valuenow="${percentage}"><span style="width:${percentage}%"></span></div></section><section class="passport-zone passport-zone-dates"><p class="passport-meta">首次打卡：${date(first)}<br>最近打卡：${date(last)}</p></section><section class="passport-zone passport-zone-controls"><div class="passport-controls"><button type="button" data-passport-filter="all" class="${state.filter === 'all' ? 'active' : ''}">全部</button><button type="button" data-passport-filter="earned" class="${state.filter === 'earned' ? 'active' : ''}">已收藏</button><button type="button" data-passport-filter="locked" class="${state.filter === 'locked' ? 'active' : ''}">未收藏</button><button type="button" data-toggle-sound>${settings.sound ? '🔊 音效開啟' : '🔇 音效關閉'}</button><button type="button" data-toggle-vibration>${settings.vibration ? '📳 震動開啟' : '📳 震動關閉'}</button></div></section>`;
    let details = document.getElementById('passportDetails');
    if (!details) { details = document.createElement('div'); details.id = 'passportDetails'; (document.getElementById('annualEncounter') || host).after(details); }
    details.replaceChildren();
    for (const selector of ['.passport-zone-identity', '.passport-zone-progress', '.passport-zone-dates', '.passport-zone-controls']) details.append(summary.querySelector(selector));
    const visible = state.temples.filter(temple => {
      const earned = validVisit(state.records.get(temple.id));
      return state.filter === 'all' || (state.filter === 'earned' ? earned : !earned);
    });
    host.innerHTML = visible.map(temple => {
      const visit = state.records.get(temple.id);
      const earned = validVisit(visit);
      const official = assetStatusFor(temple.id) === 'official';
      return `<article class="stamp-card ${earned ? 'earned' : 'locked'}"><span class="lock" aria-hidden="true">${earned ? '✓' : '🔒'}</span><button type="button" data-open-stamp="${escapeHtml(temple.id)}" aria-label="查看${escapeHtml(temple.name)}巡禮紀念章"><span class="stamp-art"><img src="${escapeHtml(assetFor(temple.id))}" onerror="this.onerror=null;this.src='./images/stamps/placeholder.svg'" alt="${escapeHtml(temple.name)}${earned ? (official ? '巡禮紀念章' : '暫用紀念章') : '未取得紀念章'}"></span><strong class="stamp-name">${escapeHtml(temple.name)}</strong><small>${earned ? `首次取得：${date(visit.time)}` : '尚未取得'}</small>${official ? '<small class="official">巡禮紀念章</small>' : '<small class="temporary">暫用圖稿</small>'}</button></article>`;
    }).join('') || '<div class="empty">此篩選條件沒有印章。</div>';
    document.getElementById('stampCount').textContent = `已收集 ${stamped.length}／${state.temples.length} 枚`;
  }

  function dialog(id, className = 'sheet info-sheet') {
    let element = document.getElementById(id);
    if (!element) {
      element = document.createElement('dialog');
      element.id = id;
      element.className = className;
      document.body.append(element);
    }
    return element;
  }

  function openStamp(id) {
    const temple = state.temples.find(item => item.id === id);
    if (!temple) return;
    const visit = state.records.get(id);
    const earned = validVisit(visit);
    const modal = dialog('stampDetailModal');
    const official = assetStatusFor(id) === 'official';
    modal.innerHTML = `<h2>${escapeHtml(temple.name)}</h2><div class="info-body stamp-detail"><img class="stamp-detail-art" src="${escapeHtml(assetFor(id))}" onerror="this.onerror=null;this.src='./images/stamps/placeholder.svg'" alt="${escapeHtml(temple.name)}${official ? '巡禮紀念章' : '暫用紀念章'}"><p>${earned ? `首次取得：${date(visit.time)}` : '尚未通過 GPS 驗證與拍照打卡，尚未取得紀念章。'}</p><p class="passport-note">${official ? '此為「媽祖智慧打卡」自行設計的數位巡禮紀念章，僅供個人巡禮紀錄與文化教育使用，非宮廟官方發行。' : '目前顯示暫用圖稿，巡禮紀念章確認後將依此宮廟 ID 更新。'}</p></div>${earned ? `<button type="button" data-passport-record="${escapeHtml(id)}">查看對應打卡紀錄</button>` : ''}<button type="button" class="secondary" data-close-passport-dialog>關閉</button>`;
    modal.showModal();
  }

  function playFeedback() {
    const setting = preferences();
    if (setting.vibration && navigator.vibrate) navigator.vibrate([30, 35, 55]);
    if (!setting.sound || !window.AudioContext) return;
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.setValueAtTime(270, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(130, context.currentTime + .16);
      gain.gain.setValueAtTime(.09, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .22);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + .22);
    } catch {}
  }

  function showCeremony(temple) {
    playFeedback();
    const modal = dialog('stampCeremonyModal', 'sheet ceremony');
    modal.innerHTML = `<img class="ceremony-stamp" src="${escapeHtml(assetFor(temple.id))}" onerror="this.onerror=null;this.src='./images/stamps/placeholder.svg'" alt="${escapeHtml(temple.name)}巡禮紀念章"><h2>成功取得巡禮紀念章</h2><p>${escapeHtml(temple.name)}</p><p class="blessing">媽祖慈悲・福佑平安</p><button type="button" data-close-passport-dialog>略過</button>`;
    modal.showModal();
    window.setTimeout(() => { if (modal.open) modal.close(); }, 2000);
      return modal;
  }

  const certificateEligible = () => window.mazuAchievements.calculate(state.temples,state.records)
    .achievements.some(item => item.id === 'master' && item.unlocked);

  async function openCertificate() {
    const journey = state.journey;
    if (!journey || !certificateEligible()) return;
    const saved = await window.mazuJourneys.getCertificate(journey.id);
    if (state.journey?.id !== journey.id || !certificateEligible()) return;
    if (saved?.imageDataUrl) {
      if (!/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(saved.imageDataUrl)) throw Error('證書圖片格式不正確。');
      showCertificate(saved.imageDataUrl, journey.status === 'active');
      return;
    }
    if (journey.status !== 'active') throw Error('此歷史旅程尚未保存證書。');
    certificateForm();
  }

  function certificateForm() {
    const modal = dialog('certificateModal', 'sheet certificate-dialog');
    let savedName = '';
    let baseline = null; try { baseline = personalValue(nameKey); savedName = baseline || ''; } catch {}
    modal.dataset.journeyId = state.journey.id;
    modal.dataset.nameBaseline = JSON.stringify(baseline);
    modal.innerHTML = `<h2>巡禮完成紀念證書</h2><div class="info-body"><p>請輸入要印在本機紀念證書上的姓名或暱稱。資料只保存在此裝置，不會上傳。</p><label>姓名或暱稱<input id="certificateName" maxlength="30" value="${escapeHtml(savedName)}"></label></div><button type="button" data-generate-certificate>產生 PNG 紀念證書</button><button type="button" class="secondary" data-close-passport-dialog>取消</button>`;
    if (!modal.open) modal.showModal();
  }

  function certificateCanvas(name) {
    const canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 800;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff8ef'; context.fillRect(0, 0, 1200, 800);
    context.strokeStyle = '#a83432'; context.lineWidth = 18; context.strokeRect(32, 32, 1136, 736);
    context.strokeStyle = '#e1b6a5'; context.lineWidth = 4; context.strokeRect(54, 54, 1092, 692);
    context.fillStyle = '#8d302e'; context.textAlign = 'center';
    context.font = 'bold 42px serif'; context.fillText('媽祖智慧打卡', 600, 155);
    context.font = 'bold 62px serif'; context.fillText('巡禮完成紀念證書', 600, 250);
    context.font = '38px sans-serif'; context.fillStyle = '#513633'; context.fillText(name || '平安巡禮者', 600, 350);
    context.font = '28px sans-serif'; context.fillText(`已完成 ${state.temples.length} 站有效印章巡禮`, 600, 415);
    context.fillStyle = '#a83432'; context.beginPath(); context.arc(600, 535, 82, 0, Math.PI * 2); context.stroke();
    context.font = 'bold 25px serif'; context.fillText('圓滿紀念', 600, 528); context.font = '20px sans-serif'; context.fillText(date(new Date()), 600, 561);
    context.fillStyle = '#8d302e'; context.font = 'bold 30px serif'; context.fillText('媽祖慈悲・福佑平安', 600, 665);
    context.fillStyle = '#806a60'; context.font = '18px sans-serif'; context.fillText('本證書為非官方個人紀念用途，不代表官方認證、活動資格或獎勵憑證。', 600, 716);
    return canvas;
  }

  async function generateCertificate() {
    const journey = state.journey;
    const dialogNode = document.getElementById('certificateModal');
    if (!journey || journey.status !== 'active' || dialogNode.dataset.journeyId !== journey.id || !certificateEligible()) return;
    const name = document.getElementById('certificateName')?.value.trim() || '';
    try { await window.mazuJourneys.setPersonalSetting(nameKey, name, JSON.parse(document.getElementById('certificateModal')?.dataset.nameBaseline || 'null')); await refreshPersonal(); } catch { alert('姓名設定未能保存，請重試。'); return; }
    if (state.journey?.id !== journey.id || !certificateEligible()) return;
    const canvas = certificateCanvas(name);
    const imageDataUrl = canvas.toDataURL('image/png');
    try { await window.mazuJourneys.saveCertificate(journey, { name, completedAt: journey.completedAt || new Date().toISOString(), imageDataUrl, certificateVersion: 1 }); } catch (error) { alert(error.message || '證書資料未能保存。'); return; }
    showCertificate(imageDataUrl, true);
  }

  function showCertificate(url, editable) {
    const modal = dialog('certificateModal', 'sheet certificate-dialog');
    modal.dataset.journeyId = state.journey.id;
    modal.innerHTML = `<h2>巡禮完成紀念證書</h2><img class="certificate-preview" src="${url}" alt="巡禮完成紀念證書預覽"><a class="actions" download="mazu-pilgrimage-certificate.png" href="${url}">儲存 PNG 圖片</a><button type="button" data-share-certificate>分享圖片</button>${editable ? '<button type="button" data-edit-certificate>重新產生紀念證書</button>' : ''}<button type="button" class="secondary" data-close-passport-dialog>關閉</button>`;
    modal.dataset.certificateUrl = url;
    if (!modal.open) modal.showModal();
  }

  async function shareCertificate() {
    const modal = document.getElementById('certificateModal');
    const response = await fetch(modal?.dataset.certificateUrl);
    const file = new File([await response.blob()], 'mazu-pilgrimage-certificate.png', { type: 'image/png' });
    if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
      try { await navigator.share({ title: '媽祖智慧打卡巡禮完成紀念證書', files: [file] }); return; } catch {}
    }
    alert('此瀏覽器不支援圖片分享，請使用「儲存 PNG 圖片」後再分享。');
  }

  document.addEventListener('mazu-render', event => {
    state.journey = event.detail.journey;
    state.temples = event.detail.temples;
    state.records = event.detail.records;
    render();
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.passportFilter) { state.filter = button.dataset.passportFilter; render(); }
    if (button.dataset.openStamp) openStamp(button.dataset.openStamp);
    if (button.hasAttribute('data-toggle-sound')) { const next = preferences(); next.sound = !next.sound; savePreferences(next).catch(()=>alert('設定未能保存，請重試。')); }
    if (button.hasAttribute('data-toggle-vibration')) { const next = preferences(); next.vibration = !next.vibration; savePreferences(next); render(); }
    if (button.hasAttribute('data-open-certificate')) openCertificate().catch(error=>alert(error.message));
    if (button.hasAttribute('data-edit-certificate') && state.journey?.id === button.closest('dialog').dataset.journeyId) certificateForm();
    if (button.hasAttribute('data-generate-certificate') && !button.disabled) {
      button.disabled = true;
      generateCertificate().finally(()=>{button.disabled=false;});
    }
    if (button.hasAttribute('data-share-certificate')) shareCertificate();
    if (button.dataset.passportRecord) document.dispatchEvent(new CustomEvent('mazu-passport-record', { detail: button.dataset.passportRecord }));
    if (button.hasAttribute('data-close-passport-dialog')) button.closest('dialog')?.close();
  });
  // Protect only project artwork, never user photos or generated share images.
  const protectedArtwork = 'img[src*="/stamps/temple_"], img[src*="/achievements/achievement_"], img[src*="experience-stamp-approved"], img[src*="passport-cover-mazu-q"], .brand img, .location-avatar img, img.nav-home-flag, img.nav-compass, .home-card img';
  function shieldArtwork() {
    document.querySelectorAll(protectedArtwork).forEach(img => {
      if (img.parentElement?.classList.contains('image-shield')) return;
      const shield = document.createElement('span');
      shield.className = 'image-shield';
      img.before(shield);
      shield.append(img);
      img.draggable = false;
    });
  }
  document.addEventListener('contextmenu', event => {
    if (event.target.closest?.('.image-shield')) event.preventDefault();
  });
  new MutationObserver(shieldArtwork).observe(document.body, { childList: true, subtree: true });
  shieldArtwork();
  fetch('./images/stamps/stamp-manifest.json', { cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(manifest => {
    if (manifest) state.manifest = manifest;
    document.dispatchEvent(new Event('mazu-passport-ready'));
  }).catch(() => document.dispatchEvent(new Event('mazu-passport-ready')));
  window.mazuPassport = { showCeremony, render };
})();
