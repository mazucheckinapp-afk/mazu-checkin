(() => {
  const defaultOptions = Object.freeze({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0, retryMs: 5000 });
  let active = null, watchId = null, retryTimer = null, generation = 0, pagehideSession = null;
  const clear = () => { if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; if (retryTimer) clearTimeout(retryTimer); retryTimer = null; };
  const valid = token => active?.token === token;
  const renewToken = () => { if (!active) return null; active.token = ++generation; return active.token; };
  function deliverPosition(token, position) { if (valid(token) && !document.hidden) active.handlers.onPosition?.(position); }
  function deliverError(token, error) {
    if (!valid(token)) return;
    active.handlers.onError?.(error);
    if (error.code !== 1 && !retryTimer && !document.hidden) retryTimer = setTimeout(() => {
      retryTimer = null;
      if (!valid(token)) return;
      clear();
      const nextToken = renewToken();
      startWatch(nextToken);
    }, active.options.retryMs);
  }
  function startWatch(token) {
    if (!valid(token) || document.hidden || watchId !== null || !navigator.geolocation) return;
    const options = active.options;
    navigator.geolocation.getCurrentPosition(position => deliverPosition(token, position), error => deliverError(token, error), options);
    watchId = navigator.geolocation.watchPosition(position => deliverPosition(token, position), error => { if (!valid(token)) return; if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; deliverError(token, error); }, options);
  }
  function start(owner, handlers = {}, options = {}) {
    if (!navigator.geolocation) { handlers.onError?.(new Error('瀏覽器無法使用定位，請透過 HTTPS 網址開啟。')); return false; }
    if (active && active.owner !== owner) { const prior = active; clear(); active = null; prior.handlers.onPreempted?.(); }
    if (active?.owner === owner) clear();
    active = { owner, handlers, options: { ...defaultOptions, ...options }, token: ++generation };
    startWatch(active.token); return true;
  }
  function stop(owner) { if (!active || (owner && active.owner !== owner)) return false; clear(); active = null; generation += 1; return true; }
  function status() { return { owner: active?.owner || null, generation, watching: watchId !== null, retrying: retryTimer !== null }; }
  function suspend() { if (!active) return; clear(); renewToken(); active.handlers.onPause?.(); }
  function resume() { if (!active || document.hidden) return; const token = renewToken(); startWatch(token); active.handlers.onResume?.(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); else resume(); });
  window.addEventListener('pagehide', event => {
    pagehideSession = event.persisted && active ? { owner: active.owner, handlers: active.handlers, options: active.options } : null;
    stop();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted || !pagehideSession || active) return;
    const session = pagehideSession;
    pagehideSession = null;
    start(session.owner, session.handlers, session.options);
  });
  window.mazuGpsCoordinator = { start, stop, status, defaultOptions };
  window.dispatchEvent(new CustomEvent('mazu-gps-coordinator-ready'));
})();
