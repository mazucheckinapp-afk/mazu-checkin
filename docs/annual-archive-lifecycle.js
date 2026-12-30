(() => {
  'use strict';
  let running = false, confirming = false;
  window.mazuAnnualLifecycleBusy = () => running || confirming;
  let requested = false;
  let latestPreview = null;
  let dismissed = '';
  let panel;
  async function showRollover(result) {
    if (!window.mazuAnnualArchiveStore.editingTestGate()) return;
    if (result.status !== 'awaiting-confirmation' && result.status !== 'unanchored-clock') {
      latestPreview = null;
      panel?.remove(); panel = null; dismissed = '';
      return;
    }
    const preview = await window.mazuAnnualArchiveStore.inspectRollover();
    latestPreview = preview;
    const identity = `${preview.previousYear}:${preview.targetYear}:${preview.date}`;
    if (!panel) {
      panel = document.createElement('section');
      panel.className = 'card';
      panel.id = 'annualRollover';
      panel.setAttribute('role','region');
      document.getElementById('pilgrimageStory')?.before(panel);
      panel.addEventListener('click', async event => {
        const button=event.target.closest('button'); if (!button) return;
        if (button.hasAttribute('data-rollover-later')) {
          dismissed=latestPreview ? `${latestPreview.previousYear}:${latestPreview.targetYear}:${latestPreview.date}` : ''; panel.querySelector('[data-rollover-body]').hidden=true; return;
        }
        if (button.hasAttribute('data-rollover-open')) { panel.querySelector('[data-rollover-body]').hidden=false; return; }
        if (!button.hasAttribute('data-rollover-confirm') || !latestPreview) return;
        button.disabled=true; confirming=true;
        try { await window.mazuAnnualArchiveStore.confirmRollover(latestPreview); dismissed=''; await check(); }
        catch(error) { latestPreview=null; await check(); const status=panel?.querySelector('[data-rollover-status]'); if(status) status.textContent=error.message||'資料已改變，請重新檢查。'; }
        finally { confirming=false; if(button.isConnected) button.disabled=false; }
      });
    }
    panel.innerHTML = `<h2>新年度・新旅程</h2><button type="button" data-rollover-open>檢查新年度</button><div data-rollover-body ${dismissed===identity?'hidden':''}><p>原年度：${preview.previousYear===null?'無法確認':preview.previousYear+' 年'}；裝置顯示新年度：${preview.targetYear} 年；裝置日期：${preview.date}。</p><p>${preview.previousYear===null?'確認只會建立年度基準，不會自動修改歷史紀念冊。':preview.targetYear-preview.previousYear>1?'日期跨越多個年度，請特別確認手機日期是否正確。':'請先確認手機日期正確；確認前不會自動封存或建立新年度。'}</p><button type="button" data-rollover-confirm>確認日期，迎接新年度</button><button type="button" data-rollover-later>稍後確認</button></div><p data-rollover-status role="status"></p>`;
  }
  async function check() {
    if (!window.mazuAnnualArchiveStore?.testGate) return;
    if (running) { requested = true; return; }
    running = true;
    try {
      do {
        requested = false;
        const now = new Date();
        const result = await window.mazuAnnualArchiveStore.scan(now);
        await showRollover(result);
        window.dispatchEvent(new CustomEvent('mazu-annual-archive-checked', { detail: result }));
      } while (requested);
    } catch (error) {
      window.dispatchEvent(new CustomEvent('mazu-annual-archive-error', { detail: { message: error.message } }));
    } finally { running = false; }
  }
  window.addEventListener('mazu-pilgrimage-ready', check);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  window.addEventListener('pageshow', event => { if (event.persisted) check(); });
  if (window.mazuPilgrimage) check();
})();
