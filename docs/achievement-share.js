(() => {
  'use strict';
  const SITE = 'https://mazucheckinapp-afk.github.io/mazu-checkin/';
  const copy = achievement => `我完成了媽祖智慧打卡「${achievement.title}」成就！\n\n${achievement.greeting}\n\n跟著媽祖走，平安一路同行。\n${SITE}\n#媽祖智慧打卡 #智慧文化巡禮 #臺灣宮廟文化`;
  const image = url => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error('成就紀念章無法讀取。')); img.src = url; });
  const blob = canvas => new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  async function card(achievement) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1080;
    const c = canvas.getContext('2d'), gradient = c.createLinearGradient(0, 0, 1080, 1080);
    gradient.addColorStop(0, achievement.colour); gradient.addColorStop(1, '#fff3e0'); c.fillStyle = gradient; c.fillRect(0, 0, 1080, 1080);
    c.strokeStyle = '#fff4dc'; c.lineWidth = 10; c.strokeRect(42, 42, 996, 996);
    c.fillStyle = '#fffdf9'; c.font = '700 52px "Microsoft JhengHei", "Noto Sans TC", sans-serif'; c.fillText('媽祖智慧打卡', 90, 132);
    c.font = '500 27px "Microsoft JhengHei", "Noto Sans TC", sans-serif'; c.fillText('SMART CULTURAL PILGRIMAGE', 92, 178);
    const badge = await image(achievement.asset); const ratio = Math.min(460 / badge.width, 460 / badge.height); c.drawImage(badge, 540 - badge.width * ratio / 2, 240, badge.width * ratio, badge.height * ratio);
    c.textAlign = 'center'; c.fillStyle = '#fffdf9'; c.font = '700 70px "Microsoft JhengHei", "Noto Sans TC", sans-serif'; c.fillText(achievement.title, 540, 765);
    c.font = '600 38px "Microsoft JhengHei", "Noto Sans TC", sans-serif'; c.fillText(`完成進度 ${achievement.current}／${achievement.target}`, 540, 830);
    c.font = '500 27px "Microsoft JhengHei", "Noto Sans TC", sans-serif'; (achievement.greeting.match(/.{1,24}/g) || [achievement.greeting]).slice(0, 2).forEach((line, index) => c.fillText(line, 540, 887 + index * 36));
    c.font = '500 22px "Microsoft JhengHei", "Noto Sans TC", sans-serif'; c.fillText(SITE, 540, 970); c.fillText('學生專題製作，非廟方官方服務', 540, 1010);
    return blob(canvas);
  }
  function download(value, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(value); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  async function open(achievement) {
    if (!achievement?.unlocked) return;
    let png; const dialog = document.createElement('dialog'); dialog.className = 'sheet achievement-share-sheet';
    dialog.innerHTML = `<h2>分享${achievement.title}</h2><p class="share-note">圖卡只在此裝置產生，不含 GPS、姓名、照片、心得、打卡時間或路線。將開啟系統分享選單，請自行選擇 LINE、Threads、Instagram 或其他 App。</p><img class="share-preview" alt="${achievement.title}成就圖卡預覽"><textarea class="share-text-preview" readonly aria-label="分享文字"></textarea><div class="share-actions"><button data-a="share">LINE</button><button data-a="share">Threads</button><button data-a="share">Instagram</button><button data-a="share">更多分享</button><button class="secondary" data-a="save">儲存成就圖片</button><button class="secondary" data-a="copy">複製分享文字</button><button class="secondary" data-a="close">關閉</button></div><p class="share-status" role="status"></p>`;
    document.body.append(dialog); const status = dialog.querySelector('.share-status'), preview = dialog.querySelector('img'), text = dialog.querySelector('textarea'); text.value = copy(achievement);
    dialog.showModal();
    try { png = await card(achievement); preview.src = URL.createObjectURL(png); status.textContent = '成就圖卡已在此裝置產生。'; } catch (error) { status.textContent = error.message; }
    dialog.addEventListener('click', async e => { const action = e.target.dataset.a; if (!action) return; if (action === 'close') return dialog.close(); if (!png) return; if (action === 'save') { download(png, `媽祖智慧打卡-${achievement.id}.png`); status.textContent = '已提出圖片儲存。'; return; } if (action === 'copy') { try { await navigator.clipboard.writeText(text.value); status.textContent = '分享文字已複製。'; } catch { text.focus(); text.select(); status.textContent = '已選取文字，請手動複製。'; } return; } const file = new File([png], `媽祖智慧打卡-${achievement.id}.png`, { type: 'image/png' }); try { if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) await navigator.share({ title: `媽祖智慧打卡｜${achievement.title}`, text: text.value, files: [file] }); else status.textContent = '此裝置未支援圖片系統分享；請儲存圖片並複製文字後，自行選擇 LINE、Threads 或 Instagram。'; } catch (error) { if (error.name !== 'AbortError') status.textContent = '系統分享未完成；可改用儲存圖片與複製文字。'; } });
    dialog.addEventListener('close', () => { if (preview.src.startsWith('blob:')) URL.revokeObjectURL(preview.src); dialog.remove(); });
  }
  window.mazuAchievementShare = { open, card, text: copy };
})();
