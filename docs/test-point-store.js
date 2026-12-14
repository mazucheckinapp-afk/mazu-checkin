(() => {
  const DB_NAME = 'mazu-test-points';
  const DB_VERSION = 1;
  const STORE = 'records';
  let database;

  function open() {
    if (database) return Promise.resolve(database);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          const store = request.result.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('pointId', 'pointId', { unique: false });
        }
      };
      request.onsuccess = () => { database = request.result; resolve(database); };
      request.onerror = () => reject(request.error);
    });
  }

  async function list(pointId) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).index('pointId').getAll(pointId);
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async function save(record) {
    if (!record?.pointId || !record?.isTestRecord) throw new Error('只能儲存已標記的功能測試紀錄。');
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const item = { ...record, id: record.id || `${record.pointId}:${Date.now()}`, savedAt: new Date().toISOString() };
      tx.objectStore(STORE).put(item);
      tx.oncomplete = () => resolve(item.id);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clear(pointId) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const index = tx.objectStore(STORE).index('pointId');
      const request = index.openCursor(IDBKeyRange.only(pointId));
      request.onsuccess = event => { const cursor = event.target.result; if (cursor) { cursor.delete(); cursor.continue(); } };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function remove(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  }

  window.mazuTestPoints = { open, list, save, clear, remove };
})();
