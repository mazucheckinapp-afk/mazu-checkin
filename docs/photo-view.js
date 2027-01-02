(() => {
  const diagnostics = false;
  const records = [];
  let sequence = 0;
  const names = new Set(['AbortError','DataError','EncodingError','InvalidStateError',
    'NotReadableError','QuotaExceededError','TransactionInactiveError','TypeError','Error']);
  const errorName = error => names.has(error?.name) ? error.name : 'ImageError';
  const crop = value => {
    if (!value) return;
    return Object.fromEntries(['x','y','scale'].filter(key => Number.isFinite(value[key]))
      .map(key => [key, value[key]]));
  };
  function record(area, event, detail = {}) {
    if (!diagnostics) return;
    const {operation, version, attempt, stale, error, expected, applied} = detail;
    if (records.length === 160) records.shift();
    records.push({time:new Date().toISOString(),area,event,operation,version,attempt,stale,
      error:error && errorName(error),expected:crop(expected),applied:crop(applied)});
  }
  function begin(area, expected) {
    const operation = ++sequence;
    record(area,'save-start',{operation,expected});
    return operation;
  }

  if (diagnostics) {
    const host = document.querySelector('.service-section');
    if (host) {
      const panel = document.createElement('details');
      panel.innerHTML = '<summary>照片診斷（測試版）</summary><p>紀錄只留在本次開啟的頁面。發生異常後，可複製紀錄提供給教師。</p><button type="button">複製照片診斷紀錄</button><p role="status"></p><textarea aria-label="照片診斷紀錄" readonly hidden></textarea>';
      host.append(panel);
      panel.querySelector('button').onclick = async () => {
        const text = JSON.stringify({
          version:document.querySelector('meta[name="mazu-build-version"]')?.content,
          browser:navigator.userAgent,
          mode:navigator.standalone || matchMedia('(display-mode: standalone)').matches ? 'standalone' : 'browser',
          records
        },null,2);
        const field = panel.querySelector('textarea');
        const status = panel.querySelector('[role=status]');
        try {
          await navigator.clipboard.writeText(text);
          field.hidden = true;
          status.textContent = '已複製照片診斷紀錄。';
        } catch {
          field.value = text;
          field.hidden = false;
          field.select();
          status.textContent = '請手動複製下方診斷紀錄。';
        }
      };
    }
  }

  const ready = image => Boolean(image.complete && image.naturalWidth && image.naturalHeight);
  const imageError = () => new DOMException('讀取照片失敗', 'EncodingError');

  function photoView(image, {area, read, paint, failed, measure}) {
    let version = 0;
    let displayed;
    let pending;
    let cancelLoad;

    function release(node, item) {
      node.onload = node.onerror = null;
      node.removeAttribute('src');
      if (item) {
        URL.revokeObjectURL(item.url);
        record(area,'release',item);
      }
    }

    function invalidate() {
      version++;
      cancelLoad?.();
      cancelLoad = null;
      pending = null;
    }

    function clear() {
      invalidate();
      release(image,displayed);
      displayed = null;
    }

    function apply(entry, detail) {
      paint(image,entry);
      if (diagnostics) record(area,'paint',{...detail,expected:entry?.assistantTransform || entry?.transform,
        applied:measure?.(image)});
    }

    function reframe(entry, operation) {
      if (!displayed || !ready(image)) return false;
      invalidate();
      displayed = {...displayed,entry,version,operation};
      apply(entry,displayed);
      return true;
    }

    async function show(entry, {reload = false, operation = ++sequence} = {}) {
      invalidate();
      const request = version;
      pending = request;
      try {
        for (let attempt = 0; attempt < 2; attempt++) {
          let next, item;
          const detail = {operation,version:request,attempt};
          try {
            if (reload || attempt) {
              record(area,'recovery-read',detail);
              entry = await read();
            }
            if (request !== version) break;
            if (!entry?.photo) {
              clear();
              apply(entry,detail);
              return true;
            }
            if (!reload && !attempt && displayed?.entry.photo === entry.photo && ready(image)) {
              return reframe(entry,operation);
            }
            next = new Image();
            for (const attr of image.attributes) {
              if (!['src','loading','decoding'].includes(attr.name)) next.setAttribute(attr.name,attr.value);
            }
            next.decoding = 'sync';
            item = {...detail,entry,url:URL.createObjectURL(entry.photo)};
            record(area,'create',detail);
            const loaded = new Promise((resolve,reject) => {
              cancelLoad = () => resolve(false);
              next.onload = () => resolve(ready(next));
              next.onerror = () => reject(imageError());
              next.src = item.url;
            });
            // Native load and dimensions determine readiness. A detached
            // decode promise can reject when the document becomes inactive.
            if (diagnostics && typeof next.decode === 'function') {
              record(area,'decode-start',detail);
              next.decode().then(
                () => record(area,'decode-ready',{...detail,stale:request!==version}),
                error => record(area,'decode-failed',{...detail,stale:request!==version,error})
              );
            }
            const available = await loaded;
            if (request !== version) break;
            cancelLoad = null;
            if (!available) throw imageError();

            const previous = image;
            const previousItem = displayed;
            const candidate = next;
            next.onload = () => {
              if (image === candidate && displayed && pending === null && ready(candidate)) apply(displayed.entry,displayed);
            };
            next.onerror = () => {
              const stale = image !== candidate || pending !== null || ready(candidate);
              record(area,'image-error',{...(image===candidate && displayed ? displayed : detail),stale,error:imageError()});
              if (!stale) show(null,{reload:true});
            };
            previous.replaceWith(next);
            image = next;
            displayed = item;
            item = null;
            release(previous,previousItem);
            record(area,'load',detail);
            apply(entry,detail);
            if (reload || attempt) record(area,'recovery-ok',detail);
            return true;
          } catch (error) {
            if (request !== version) break;
            record(area,'load-failed',{...detail,error});
            if (attempt) {
              record(area,'recovery-failed',{...detail,error});
              failed(error);
            }
          } finally {
            if (item) release(next,item);
          }
        }
        if (request !== version) record(area,'stale',{version:request,operation,stale:true});
        return false;
      } finally {
        if (request === version) {
          pending = null;
          cancelLoad = null;
        }
      }
    }
    return { show, clear, reframe, get ready() { return ready(image); }, get image() { return image; } };
  }

  window.mazuPhotoView = Object.freeze({create:photoView, begin, record});
})();
