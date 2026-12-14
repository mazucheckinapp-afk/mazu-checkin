(() => {
  let owner = null;
  let userEnabled = false;
  let sentinel = null;
  let generation = 0;
  let lastMessage = '尚未啟用巡禮螢幕常亮。';

  const supported = () => Boolean(navigator.wakeLock?.request);
  const status = () => ({ owner, userEnabled, held: Boolean(sentinel), supported: supported(), message: lastMessage });
  const notify = () => window.dispatchEvent(new CustomEvent('mazu-wake-lock-state', { detail: status() }));

  async function release() {
    const current = sentinel;
    sentinel = null;
    if (current) {
      try { await current.release(); } catch { /* The browser may already have released the lock. */ }
    }
  }

  async function request(expectedOwner = owner, token = generation) {
    if (!owner || owner !== expectedOwner || !userEnabled || document.hidden) return false;
    if (!supported()) { lastMessage = '此瀏覽器不支援巡禮螢幕常亮。'; notify(); return false; }
    if (sentinel) return true;
    try {
      const next = await navigator.wakeLock.request('screen');
      if (owner !== expectedOwner || !userEnabled || token !== generation || document.hidden) {
        try { await next.release(); } catch {}
        return false;
      }
      sentinel = next;
      next.addEventListener?.('release', () => {
        if (sentinel !== next) return;
        sentinel = null;
        lastMessage = document.hidden ? '已暫停螢幕常亮；回到前景時會嘗試恢復。' : '系統已解除螢幕常亮。';
        notify();
      }, { once: true });
      lastMessage = '巡禮螢幕常亮已啟用。';
      notify();
      return true;
    } catch {
      if (owner === expectedOwner && token === generation) {
        lastMessage = '無法啟用螢幕常亮；巡禮仍可正常使用。';
        notify();
      }
      return false;
    }
  }

  async function start(nextOwner) {
    if (!nextOwner) return false;
    generation += 1;
    if (owner && owner !== nextOwner) await release();
    owner = nextOwner;
    userEnabled = true;
    lastMessage = '正在啟用巡禮螢幕常亮。';
    notify();
    return request(owner, generation);
  }

  async function stop(requestingOwner) {
    if (!owner || (requestingOwner && owner !== requestingOwner)) return false;
    generation += 1;
    owner = null;
    userEnabled = false;
    await release();
    lastMessage = '已停止巡禮螢幕常亮。';
    notify();
    return true;
  }

  async function setEnabled(enabled, requestingOwner) {
    if (!owner || (requestingOwner && owner !== requestingOwner)) return false;
    generation += 1;
    userEnabled = Boolean(enabled);
    if (!userEnabled) {
      await release();
      lastMessage = '使用者已關閉巡禮螢幕常亮。';
      notify();
      return true;
    }
    lastMessage = '正在重新啟用巡禮螢幕常亮。';
    notify();
    return request(owner, generation);
  }

  document.addEventListener('visibilitychange', async () => {
    generation += 1;
    const token = generation;
    if (document.hidden) {
      await release();
      if (owner && token === generation) { lastMessage = '已暫停螢幕常亮；回到前景時會嘗試恢復。'; notify(); }
    } else if (owner && userEnabled) {
      await release();
      request(owner, token);
    }
  });
  window.addEventListener('pagehide', () => { generation += 1; release(); });
  window.addEventListener('pageshow', event => { if (event.persisted && owner && userEnabled && !document.hidden) request(owner, generation); });

  window.mazuWakeLock = { start, stop, setEnabled, status, request };
  window.dispatchEvent(new CustomEvent('mazu-wake-lock-ready'));
})();
