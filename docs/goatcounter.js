(() => {
  const PRODUCTION_ORIGIN = 'https://mazucheckinapp-afk.github.io';
  const PRODUCTION_PATH = '/mazu-checkin/';
  const COUNT_ENDPOINT = 'https://mazu-checkin.goatcounter.com/count';
  const TOTAL_ENDPOINT = 'https://mazu-checkin.goatcounter.com/counter/TOTAL.json';
  const testConfig = window.__MAZU_GOATCOUNTER_TEST__;
  const isProduction = window.location.origin === PRODUCTION_ORIGIN
    && window.location.pathname.startsWith(PRODUCTION_PATH)
    && !navigator.webdriver;

  if (!isProduction && !testConfig) return;

  const counter = document.getElementById('siteVisitCount');
  const hideCounter = () => {
    if (!counter) return;
    counter.hidden = true;
    counter.textContent = '';
  };

  const showCounter = total => {
    if (!counter || !Number.isSafeInteger(total) || total <= 0) return hideCounter();
    counter.textContent = `網站累積造訪次數：${new Intl.NumberFormat('zh-TW').format(total)} 次`;
    counter.hidden = false;
  };

  const loadOfficialCounter = () => {
    if (!isProduction || document.querySelector('script[data-goatcounter]')) return;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://gc.zgo.at/count.js';
    script.dataset.goatcounter = COUNT_ENDPOINT;
    script.dataset.goatcounterSettings = JSON.stringify({ no_events: true });
    document.head.append(script);
  };

  const loadTotal = async () => {
    try {
      const response = await (testConfig?.fetch || window.fetch)(TOTAL_ENDPOINT, { cache: 'no-store', credentials: 'omit' });
      if (!response?.ok) throw new Error('Counter response failed');
      const payload = await response.json();
      const count = typeof payload?.count === 'number' ? payload.count : Number(String(payload?.count ?? '').replace(/,/g, ''));
      showCounter(count);
    } catch (_) {
      hideCounter();
    }
  };

  hideCounter();
  loadOfficialCounter();
  loadTotal();
})();
