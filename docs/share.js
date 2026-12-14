(() => {
  'use strict';

  const SITE_URL = 'https://mazucheckinapp-afk.github.io/mazu-checkin/';
  const BRAND = '大甲媽祖智慧打卡';
  const CTA = '立即體驗大甲媽祖智慧打卡，一起探索臺灣的宮廟文化與地方之美。';
  const TAGS = '#大甲媽祖智慧打卡 #大甲媽祖 #智慧觀光 #數位巡禮 #臺灣文化';
  const QR = [
    '11111110000011000111001111111','10000010101001111000001000001','10111010000100101000001011101','10111010111111100100101011101','10111010010111001011101011101','10000010110010111010001000001','11111110101010101010101111111','00000000011100110000000000000','11111011110111100100110101010','10010100001100001011111110001','11101111101000010100110110000','11011000000010101010001111010','11011111111111100100000101100','00111001110101100111111110001','00001110011001010110011001100','10011000010110000001110000010','01010010011111110111000101100','10110001001100101111111110101','10101111010000111100100110100','10011100001110111010000010010','10100111000011011101111110111','00000000101101001010100011111','11111110110000110101101011100','10000010001000110001100010011','10111010110011100100111110110','10111010110100001111100001101','10111010111011010010111111110','10000010100010111000110111010','11111110111111111101001100100'
  ];
  let state = null;
  let dialog = null;
  let preview = null;
  let status = null;
  let shareBlob = null;
  let textPreview = null;

  function clipped(value, max) {
    const chars = Array.from(String(value || '').trim());
    return chars.length > max ? `${chars.slice(0, max).join('')}…` : chars.join('');
  }

  function shareText() {
    const reflection = state.includeReflection.checked ? clipped(state.visit.reflection, 180) : '';
    const body = reflection || `我已完成${state.temple.name}的巡禮打卡，目前已走訪${state.total}間宮廟中的${state.completed}間。跟著媽祖的足跡，一起探索臺灣地方文化！`;
    return `${state.temple.name}\n${body}\n\n巡禮進度：${state.completed}/${state.total} 站\n${BRAND}\n${CTA}\n${SITE_URL}\n${TAGS}`;
  }

  function imageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      if (!blob) return resolve(null);
      const url = URL.createObjectURL(blob);
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('巡禮照片無法讀取。')); };
      image.src = url;
    });
  }

  function imageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('宮廟印章無法讀取。'));
      image.src = url;
    });
  }

  function drawContain(context, image, x, y, width, height) {
    const ratio = Math.min(width / image.width, height / image.height);
    const drawWidth = image.width * ratio;
    const drawHeight = image.height * ratio;
    context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  }

  function drawQr(context, x, y, size) {
    const unit = size / QR.length;
    context.fillStyle = '#fff';
    context.fillRect(x, y, size, size);
    context.fillStyle = '#241411';
    QR.forEach((row, rowIndex) => Array.from(row).forEach((cell, columnIndex) => {
      if (cell === '1') context.fillRect(x + columnIndex * unit, y + rowIndex * unit, Math.ceil(unit), Math.ceil(unit));
    }));
  }

  async function renderCard() {
    if (!state) return;
    status.textContent = '正在於此裝置產生分享圖卡…';
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext('2d');
    const gradient = context.createLinearGradient(0, 0, 1080, 1350);
    gradient.addColorStop(0, '#7f292b');
    gradient.addColorStop(0.56, '#b95043');
    gradient.addColorStop(1, '#f2d5a5');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1080, 1350);
    context.strokeStyle = '#d8af58';
    context.lineWidth = 8;
    context.strokeRect(38, 38, 1004, 1274);
    context.fillStyle = '#fff6ea';
    context.font = '700 48px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    context.fillText(BRAND, 90, 125);
    context.font = '600 28px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    context.fillStyle = '#f6dc9b';
    context.fillText('智慧旅遊・地方文化・數位巡禮', 90, 173);
    context.fillStyle = '#fffaf5';
    context.font = '700 61px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    context.fillText(state.temple.name, 90, 270);
    const photo = state.includePhoto.checked ? await imageFromBlob((state.visit.photos || [])[0]) : null;
    context.fillStyle = '#fff7f0';
    context.fillRect(90, 320, 900, 515);
    if (photo) drawContain(context, photo, 90, 320, 900, 515);
    else {
      context.fillStyle = '#8d5146';
      context.font = '500 34px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
      context.fillText('本次未選擇巡禮照片', 355, 585);
    }
    const stamp = await imageFromUrl(`./images/stamps/${state.temple.id}.webp`);
    drawContain(context, stamp, 90, 875, 210, 210);
    context.fillStyle = '#fff9f4';
    context.font = '600 34px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    context.fillText(`已完成 ${state.completed}／${state.total} 站巡禮`, 332, 930);
    const reflection = state.includeReflection.checked ? clipped(state.visit.reflection, 70) : '';
    context.font = '600 29px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    context.fillStyle = '#fff2df';
    const copy = reflection || '跟著媽祖的足跡，一起探索臺灣地方文化！';
    const lines = copy.match(/.{1,24}/g) || [copy];
    lines.slice(0, 3).forEach((line, index) => context.fillText(line, 332, 985 + index * 43));
    (window.mazuQr?.draw || drawQr)(context, 820, 1050, 150);
    context.font = '500 20px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    context.fillText('掃描體驗 PWA', 820, 1230);
    context.font = '700 42px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    context.fillStyle = '#f6dc9b';
    context.fillText('跟著媽祖，探索臺灣', 90, 1240);
    shareBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    preview.src = URL.createObjectURL(shareBlob);
    textPreview.value = shareText();
    status.textContent = '圖卡已在此裝置完成；分享、儲存或複製皆須由您主動操作。';
  }

  function createDialog() {
    dialog = document.createElement('dialog');
    dialog.className = 'sheet share-sheet';
    const title = document.createElement('h2');
    title.textContent = '分享我的巡禮足跡';
    const note = document.createElement('p');
    note.className = 'share-note';
    note.textContent = '分享圖片不含精確 GPS 座標；圖卡在本機產生，實際社群發布須由您在系統分享選單自行確認。';
    preview = document.createElement('img');
    preview.className = 'share-preview';
    preview.alt = '巡禮分享圖卡預覽';
    const options = document.createElement('div');
    options.className = 'share-options';
    const photo = document.createElement('input'); photo.type = 'checkbox'; photo.checked = true; photo.id = 'sharePhoto';
    const reflection = document.createElement('input'); reflection.type = 'checkbox'; reflection.checked = true; reflection.id = 'shareReflection';
    const photoLabel = document.createElement('label'); photoLabel.htmlFor = photo.id; photoLabel.append(photo, ' 納入巡禮照片');
    const reflectionLabel = document.createElement('label'); reflectionLabel.htmlFor = reflection.id; reflectionLabel.append(reflection, ' 納入心得摘要');
    options.append(photoLabel, reflectionLabel);
    textPreview = document.createElement('textarea');
    textPreview.className = 'share-text-preview';
    textPreview.readOnly = true;
    textPreview.rows = 6;
    textPreview.setAttribute('aria-label', '完整分享文字，可在不支援自動複製時手動複製');
    const actions = document.createElement('div'); actions.className = 'share-actions';
    const makeButton = (text, action, secondary = false) => { const button = document.createElement('button'); button.type = 'button'; button.textContent = text; button.dataset.shareAction = action; if (secondary) button.className = 'secondary'; return button; };
    actions.append(makeButton('分享巡禮圖卡', 'share'), makeButton('儲存分享圖片', 'save', true), makeButton('複製完整分享文字', 'copy-text', true), makeButton('複製網站連結', 'copy-url', true));
    const website = document.createElement('a'); website.href = SITE_URL; website.target = '_blank'; website.rel = 'noopener noreferrer'; website.className = 'secondary'; website.textContent = '前往大甲媽祖智慧打卡網站'; actions.append(website);
    const cancel = makeButton('取消', 'cancel', true); actions.append(cancel);
    status = document.createElement('p'); status.className = 'share-status'; status.setAttribute('role', 'status');
    dialog.append(title, note, preview, options, textPreview, actions, status);
    photo.addEventListener('change', renderCard); reflection.addEventListener('change', renderCard);
    dialog.addEventListener('click', async event => {
      const action = event.target.closest('[data-share-action]')?.dataset.shareAction;
      if (!action) return;
      if (action === 'cancel') { dialog.close(); return; }
      if (action === 'copy-text' || action === 'copy-url') {
        try { await navigator.clipboard.writeText(action === 'copy-text' ? shareText() : SITE_URL); status.textContent = action === 'copy-text' ? '完整分享文字已複製。' : '正式網站連結已複製。'; } catch { if (action === 'copy-text') { textPreview.focus(); textPreview.select(); status.textContent = '此瀏覽器無法自動複製；已選取完整文字，可手動複製。'; } else status.textContent = `無法自動複製，請手動複製：${SITE_URL}`; }
        return;
      }
      if (!shareBlob) await renderCard();
      if (action === 'save') {
        const link = document.createElement('a'); link.href = URL.createObjectURL(shareBlob); link.download = `大甲媽祖智慧打卡-${state.temple.id}.png`; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); status.textContent = '已提出圖片儲存；請依瀏覽器提示完成操作。'; return;
      }
      if (action === 'share') {
        const file = new File([shareBlob], `大甲媽祖智慧打卡-${state.temple.id}.png`, { type: 'image/png' });
        try {
          if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) await navigator.share({ title: BRAND, text: shareText(), files: [file] });
          else status.textContent = '此裝置未支援圖片系統分享；請儲存圖片並複製文字後手動發布。';
        } catch (error) { if (error.name !== 'AbortError') status.textContent = '系統分享未完成；可改用儲存圖片及複製文字。'; }
      }
    });
    document.body.append(dialog);
    return { photo, reflection };
  }

  window.mazuShare = {
    async open(data) {
      if (!dialog) {
        const inputs = createDialog();
        state = { ...data, includePhoto: inputs.photo, includeReflection: inputs.reflection };
      } else state = { ...data, includePhoto: dialog.querySelector('#sharePhoto'), includeReflection: dialog.querySelector('#shareReflection') };
      dialog.showModal();
      try { await renderCard(); } catch (error) { status.textContent = `${error.message} 您可取消後重新開啟。`; }
    },
    siteUrl: SITE_URL,
    drawQr: (...args) => (window.mazuQr?.draw || drawQr)(...args)
  };
})();
