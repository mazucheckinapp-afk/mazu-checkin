(() => {
  const PRODUCTION_ORIGIN = 'https://mazucheckinapp-afk.github.io';
  const PRODUCTION_PATH = '/mazu-checkin/';
  const API_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxnFM1i2M9bf502x0KoypKzc1vy4mnozSwu29Qd9Uox3HDeWPDeSP7rzm4Cjy8ZBB4f/exec';
  const RID_KEY = 'mazu_visitor_counter_rid_v1';
  const RID_EXPIRES_KEY = 'mazu_visitor_counter_rid_expires_v1';
  const RID_TTL_MS = 8 * 60 * 60 * 1000;
  const VISITOR_STATS_COOLDOWN_MS = 180000;
  const testConfig = window.__MAZU_VISITOR_COUNTER_TEST__;
  const isProduction = window.location.origin === PRODUCTION_ORIGIN
    && window.location.pathname.startsWith(PRODUCTION_PATH)
    && !navigator.webdriver;

  if (!isProduction && !testConfig) return;

  const counter = document.getElementById('siteVisitCount');
  let sentinel = document.getElementById('siteVisitCountSentinel');
  if (!sentinel && counter) {
    sentinel = document.createElement('span');
    sentinel.id = 'siteVisitCountSentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'display:block;height:1px;overflow:hidden';
    counter.before(sentinel);
  }
  const endpoint = testConfig?.endpoint || API_ENDPOINT;
  const now = () => testConfig?.now?.() ?? Date.now();
  let statsReadInFlight = false;
  let lastStatsRequestAt = Number.NEGATIVE_INFINITY;
  let lastStatsSuccessAt = Number.NEGATIVE_INFINITY;
  let statsVisible = false;

  const hideCounter = () => {
    if (!counter) return;
    counter.hidden = true;
    counter.textContent = '';
  };
  const parseCount = value => {
    const count = typeof value === 'number' ? value : Number(String(value ?? '').replace(/,/g, ''));
    return Number.isSafeInteger(count) && count > 0 ? count : null;
  };
  const isServerCount = value => {
    const count = typeof value === 'number' ? value : Number(String(value ?? '').replace(/,/g, ''));
    return Number.isSafeInteger(count) && count >= 0;
  };
  const showCounter = value => {
    const count = parseCount(value);
    if (!counter || count === null) return hideCounter();
    counter.textContent = `網站累積造訪次數：${new Intl.NumberFormat('zh-TW').format(count)} 次`;
    counter.hidden = false;
  };
  const validRid = value => /^v_[a-f0-9]{32}$/.test(value);
  const createRid = () => {
    if (!window.crypto?.getRandomValues) return null;
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return `v_${Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')}`;
  };
  const getRid = () => {
    try {
      const current = now();
      const storedRid = localStorage.getItem(RID_KEY);
      const expiresAt = Number(localStorage.getItem(RID_EXPIRES_KEY));
      if (validRid(storedRid) && Number.isFinite(expiresAt) && expiresAt > current) return storedRid;
      const rid = createRid();
      if (!rid) return null;
      localStorage.setItem(RID_KEY, rid);
      localStorage.setItem(RID_EXPIRES_KEY, String(current + RID_TTL_MS));
      return rid;
    } catch (_) {
      return null;
    }
  };
  const read = async () => {
    const response = await fetch(`${endpoint}?action=read`, { cache: 'no-store', credentials: 'omit' });
    if (!response.ok) throw new Error('Visitor counter read failed');
    const payload = await response.json();
    if (payload?.ok !== true || !isServerCount(payload.count)) throw new Error('Visitor counter read payload invalid');
    return payload;
  };
  const increment = async rid => {
    const body = new URLSearchParams({ action: 'inc', rid });
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
      cache: 'no-store',
      credentials: 'omit'
    });
    if (!response.ok) throw new Error('Visitor counter write failed');
    const payload = await response.json();
    if (payload?.ok !== true || typeof payload.recorded !== 'boolean' || !isServerCount(payload.count)) throw new Error('Visitor counter write payload invalid');
    return payload;
  };
  const isGuideVisible = () => document.getElementById('guide')?.classList.contains('active');
  const isForeground = () => document.visibilityState === 'visible';
  const isOnline = () => navigator.onLine !== false;
  const isSentinelVisible = () => {
    if (!sentinel || !isGuideVisible()) return false;
    const rect = sentinel.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  };
  const canReadStats = () => isForeground()
    && isGuideVisible()
    && statsVisible
    && isOnline()
    && !statsReadInFlight
    && now() - lastStatsRequestAt >= VISITOR_STATS_COOLDOWN_MS;
  const requestStatsRead = () => {
    statsVisible = isSentinelVisible();
    if (!canReadStats()) return;
    statsReadInFlight = true;
    lastStatsRequestAt = now();
    read()
      .then(payload => {
        lastStatsSuccessAt = now();
        showCounter(payload.count);
      })
      .catch(() => hideCounter())
      .finally(() => { statsReadInFlight = false; });
  };
  const recordVisit = () => {
    const rid = getRid();
    if (!rid) return;
    increment(rid).catch(() => {});
  };
  const observeStatsRegion = () => {
    if (!sentinel) return;
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        statsVisible = entries.some(entry => entry.target === sentinel && entry.isIntersecting);
        if (statsVisible) requestStatsRead();
      }, { rootMargin: '0px', threshold: 0 });
      observer.observe(sentinel);
      return;
    }
    let fallbackQueued = false;
    const checkVisibility = () => {
      if (fallbackQueued) return;
      fallbackQueued = true;
      requestAnimationFrame(() => {
        fallbackQueued = false;
        requestStatsRead();
      });
    };
    window.addEventListener('scroll', checkVisibility, { passive:true });
    window.addEventListener('resize', checkVisibility, { passive:true });
  };

  hideCounter();
  observeStatsRegion();
  window.addEventListener('mazu-panel-change', requestStatsRead);
  window.addEventListener('online', requestStatsRead);
  window.addEventListener('pageshow', requestStatsRead);
  document.addEventListener('visibilitychange', () => {
    if (isForeground()) requestStatsRead();
  });
  recordVisit();
})();
