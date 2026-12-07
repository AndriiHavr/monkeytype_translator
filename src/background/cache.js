globalThis.MTTranslationCache = (() => {
  let dbPromise;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open("mt-translation-cache", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("translations", { keyPath: "key" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    dbPromise.catch(() => { dbPromise = undefined; });
    return dbPromise;
  }

  async function get(key) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const request = db.transaction("translations", "readonly").objectStore("translations").get(key);
      request.onsuccess = () => resolve(request.result?.value);
      request.onerror = () => reject(request.error);
    });
  }

  async function put(key, value) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("translations", "readwrite");
      transaction.objectStore("translations").put({ key, value, updatedAt: Date.now() });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  }

  return { get, put };
})();
