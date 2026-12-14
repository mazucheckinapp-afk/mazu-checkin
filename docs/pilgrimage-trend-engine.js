(() => {
  const defaults = Object.freeze({ sampleIntervalMs: 5000, windowMs: 30000, minimumSamples: 5, minimumDeltaMetres: 10, confirmations: 2 });
  const median = values => { const sorted = [...values].sort((a, b) => a - b); return sorted[Math.floor(sorted.length / 2)]; };

  function createTrendEngine(options = {}) {
    const config = { ...defaults, ...options.config };
    const now = options.now || (() => Date.now());
    const distanceMetres = options.distanceMetres || ((coords, target) => window.mazuGpsStateMachine.distanceMetres(coords, target));
    const validPosition = options.validPosition || ((position, at, rules) => window.mazuGpsStateMachine.validPosition(position, at, rules));
    let history = [];
    let targetId = '';
    let confirmedTrend = 'analysing';
    let pendingTrend = '';
    let pendingTrendCount = 0;
    let lastTrendTimestamp = null;

    const snapshot = (accepted = false, reason = '') => ({
      trend: confirmedTrend, accepted, reason, targetId, history: history.map(item => ({ ...item })),
      pendingTrend, pendingTrendCount, lastTrendTimestamp
    });
    function reset(status = 'analysing') {
      history = []; targetId = ''; confirmedTrend = status; pendingTrend = ''; pendingTrendCount = 0; lastTrendTimestamp = null;
      return snapshot(false, 'reset');
    }
    function expire(at = now(), rules) {
      if (lastTrendTimestamp !== null && at - lastTrendTimestamp > (rules?.maxLocationAgeMs ?? 30000)) reset('waiting');
      return snapshot(false, 'refresh');
    }
    function ingest(position, target, context = {}) {
      const at = context.now ?? now();
      const rules = context.rules;
      if (!target || !validPosition(position, at, rules)) { reset('waiting'); return snapshot(false, 'invalid'); }
      if (targetId && targetId !== target.id) reset();
      if (lastTrendTimestamp !== null && position.timestamp <= lastTrendTimestamp) return snapshot(false, 'duplicate-or-out-of-order');
      if (lastTrendTimestamp !== null && position.timestamp - lastTrendTimestamp < config.sampleIntervalMs) return snapshot(false, 'interval');
      targetId = target.id;
      lastTrendTimestamp = position.timestamp;
      history.push({ timestamp: position.timestamp, distance: distanceMetres(position.coords, target), accuracy: position.coords.accuracy });
      history = history.filter(item => position.timestamp - item.timestamp <= config.windowMs);
      if (history.length < config.minimumSamples) { confirmedTrend = 'analysing'; return snapshot(true, 'sample'); }
      const smooth = history.map((_, index) => median(history.slice(Math.max(0, index - 2), index + 1).map(item => item.distance)));
      const threshold = Math.max(config.minimumDeltaMetres, ...history.map(item => item.accuracy));
      const tail = smooth.slice(-3);
      let observed;
      if (Math.max(...tail) - Math.min(...tail) < threshold) observed = 'steady';
      else {
        const delta = median(smooth.slice(-2)) - median(smooth.slice(0, 2));
        observed = delta < -threshold ? 'approaching' : (delta > threshold ? 'leaving' : 'steady');
      }
      if (observed === pendingTrend) pendingTrendCount += 1;
      else { pendingTrend = observed; pendingTrendCount = 1; }
      if (pendingTrendCount >= config.confirmations) confirmedTrend = observed;
      return snapshot(true, 'analysed');
    }
    return { config: { ...config }, ingest, reset, expire, getState: () => snapshot(false, 'read') };
  }
  const presentation = value => ({
    approaching: { label:'正在接近宮廟', color:'#368359', svg:'<path d="M4 12h10"/><path d="m10 7 5 5-5 5"/><circle fill="currentColor" cx="20" cy="12" r="3"/>' },
    leaving: { label:'正在遠離宮廟', color:'#C58A35', svg:'<circle fill="currentColor" cx="5" cy="12" r="3"/><path d="M10 12h10"/><path d="m16 7 5 5-5 5"/>' },
    steady: { label:'距離變化不明顯', color:'#929292', svg:'<circle fill="currentColor" cx="7" cy="12" r="3"/><path d="M12 12h10"/>' },
    analysing: { label:'正在分析移動趨勢', color:'#618AB6', svg:'<circle fill="currentColor" cx="6" cy="12" r="3"/><circle fill="currentColor" cx="14" cy="12" r="2"/><circle fill="currentColor" cx="20" cy="12" r="1.5"/>' },
    waiting: { label:'等待有效定位', color:'#929292', svg:'<circle fill="currentColor" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/>' }
  })[value] || null;
  window.mazuTrendEngine = { createTrendEngine, defaults, presentation };
})();
