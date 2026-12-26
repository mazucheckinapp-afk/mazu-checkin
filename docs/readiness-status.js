(() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]));

  function create({ id, owner, getPosition, getRules, isActive = () => true }) {
    let root;
    const audioText = () => {
      const audio = window.mazuAudio?.status?.();
      if (!audio) return '音效模組尚未載入';
      if (!audio.initialized) return `尚未初始化｜${audio.name}｜${audio.settings.volume}%`;
      if (audio.settings.muted || audio.settings.volume === 0) return `已靜音｜${audio.name}｜${audio.settings.volume}%`;
      if (audio.lastResult === 'error') return `播放失敗：${audio.lastError || '瀏覽器拒絕播放'}`;
      if (audio.running) return `正在播放｜${audio.name}｜${audio.settings.volume}%`;
      if (audio.hasSuccessfulPlayback) return `已成功播放｜${audio.name}｜${audio.settings.volume}%`;
      return `已初始化，尚未成功播放｜${audio.name}｜${audio.settings.volume}%`;
    };
    const locationText = () => {
      const position = getPosition?.(); const rules = getRules?.();
      if (!position) return '等待有效定位';
      if (window.mazuGpsStateMachine?.validPosition(position, Date.now(), rules)) return `定位有效｜水平精度 ${Math.round(position.coords.accuracy)}m`;
      const age = Date.now() - position.timestamp;
      if (!Number.isFinite(position.coords?.accuracy) || position.coords.accuracy < 0 || position.coords.accuracy > (rules?.maxAccuracy || 30)) return `定位精度不足｜目前 ${Math.round(position.coords?.accuracy || 0)}m`;
      if (!Number.isFinite(age) || age < 0 || age > (rules?.maxLocationAgeMs || 30000)) return '定位資料已過期，等待有效定位';
      return '等待有效定位';
    };
    const wakeText = () => {
      const wake = window.mazuWakeLock?.status?.();
      if (!wake?.supported) return '瀏覽器不支援螢幕常亮';
      if (wake.owner !== owner) return '本巡禮未持有螢幕常亮';
      if (wake.held) return '螢幕常亮已啟用';
      return wake.message || '螢幕常亮暫未啟用';
    };
    const overallText = () => {
      if (!isActive()) return '尚未開始巡禮';
      const position = getPosition?.(); const rules = getRules?.();
      if (!window.mazuGpsStateMachine?.validPosition(position, Date.now(), rules)) return '等待有效定位';
      const audio = window.mazuAudio?.status?.();
      if (audio?.settings?.muted || audio?.settings?.volume === 0) return '定位可用｜提醒音效已靜音';
      if (!audio?.hasSuccessfulPlayback) return '定位可用｜請先試聽確認提醒音效';
      return '巡禮就緒';
    };
    const refresh = () => {
      if (!root) return;
      if (owner === 'formal') {
        const audio = window.mazuAudio?.status?.(), wake = window.mazuWakeLock?.status?.();
        const gpsOK = Boolean(isActive() && window.mazuGpsStateMachine?.validPosition(getPosition?.(), Date.now(), getRules?.()));
        const wakeOK = Boolean(isActive() && wake?.owner === owner && wake?.held);
        const audioOK = Boolean(audio && !audio.settings?.muted && audio.settings?.volume > 0 && audio.hasSuccessfulPlayback && audio.lastResult !== 'error');
        const missing = [!gpsOK && 'GPS 定位', !wakeOK && '螢幕常亮', !audioOK && '聲音提醒'].filter(Boolean);
        const summary = document.getElementById('assistantReadySummary');
        if (summary) summary.textContent = !isActive() ? '尚未開始巡禮，等待啟動' : missing.length ? `尚未就緒：${missing.join('、')}` : '全部已就緒';
        root.innerHTML = `<section class="readiness-compact" aria-live="polite"><div class="readiness-grid"><div><b>📍 GPS 定位</b><small>${escape(locationText())}</small></div><div><b>☀️ 螢幕常亮</b><small>${escape(wakeText())}</small></div><div><b>🔔 聲音提醒</b><small>${escape(audioText())}</small></div></div><button type="button" class="secondary-action" data-readiness-preview="${escape(id)}">🔔 測試提醒音效</button><p class="readiness-tip">巡禮時請保持畫面前景開啟，鎖屏或切換 App 時提醒會暫停。</p></section>`;
        root.querySelector('[data-readiness-preview]')?.addEventListener('click', async () => { try { await window.mazuAudio?.playPreview?.(); } catch {} });
        return;
      }
      root.innerHTML = `<section class="notice readiness-card" aria-live="polite"><h3>✅ 智慧巡禮就緒狀態</h3><p>螢幕常亮：${escape(wakeText())}</p><p>GPS：${escape(locationText())}</p><p>提醒音效：${escape(audioText())}</p><p><strong>整體狀態：${escape(overallText())}</strong></p><button type="button" class="secondary-action" data-readiness-preview="${escape(id)}">🔔 測試提醒音效</button><p class="readiness-tip">💡 巡禮小提醒：巡禮期間請保持本 App 開啟，避免因鎖屏或切換其他 App 而錯過宮廟接近提醒。</p></section>`;
      root.querySelector('[data-readiness-preview]')?.addEventListener('click', async () => {
        try { await window.mazuAudio?.playPreview?.(); } catch { /* Status card shows a rejected playback request. */ }
      });
    };
    root = document.createElement('div'); root.id = id; refresh();
    return { element: root, refresh };
  }

  window.mazuReadiness = { create };
  window.dispatchEvent(new CustomEvent('mazu-readiness-ready'));
})();
