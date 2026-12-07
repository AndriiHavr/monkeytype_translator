globalThis.MTTranslationQueue = (() => {
  const MAX_CONCURRENT_LOOKUPS = 3;

  function create({ getSettings, getActiveRecord, getActiveIndex, onResult, scheduleScan }) {
    const results = new Map();
    const queue = new Map();
    const pending = new Set();
    const retryAfter = new Map();
    let activeLookups = 0;
    let extensionContextValid = true;

    function keyFor(word) {
      const settings = getSettings();
      return `${settings.from}|${settings.to}|${word}`;
    }

    function get(word) {
      return results.get(keyFor(word));
    }

    function clear() {
      results.clear();
      queue.clear();
      pending.clear();
      retryAfter.clear();
    }

    function enqueue(record) {
      const key = keyFor(record.word);
      if (results.has(key) || pending.has(key)) return;
      if ((retryAfter.get(key) || 0) > Date.now()) return;
      const queued = queue.get(key);
      if (!queued || priority(record.index) < priority(queued.index)) queue.set(key, record);
    }

    function priority(index) {
      const distance = index - getActiveIndex();
      if (distance < 0) return 10000 + Math.abs(distance);
      const urgentWindow = getSettings().urgentWindow;
      return distance <= urgentWindow ? distance : 100 + distance;
    }

    function takeNext() {
      let bestKey;
      let bestRecord;
      let bestPriority = Infinity;
      for (const [key, record] of queue) {
        const candidate = priority(record.index);
        if (candidate < bestPriority) {
          bestKey = key;
          bestRecord = record;
          bestPriority = candidate;
        }
      }
      if (bestKey) queue.delete(bestKey);
      return bestRecord;
    }

    function process() {
      while (activeLookups < MAX_CONCURRENT_LOOKUPS) {
        const record = takeNext();
        if (!record) return;
        const key = keyFor(record.word);
        if (results.has(key) || pending.has(key)) continue;
        pending.add(key);
        activeLookups += 1;
        void translate(record.word)
          .then((response) => {
            pending.delete(key);
            if (response?.ok) {
              results.set(key, response);
              retryAfter.delete(key);
              if (getActiveRecord()?.word === record.word) onResult();
            } else if (extensionContextValid) {
              retryAfter.set(key, Date.now() + 5_000);
              setTimeout(scheduleScan, 5_050);
            }
          })
          .catch(() => pending.delete(key))
          .finally(() => {
            activeLookups -= 1;
            if (extensionContextValid) process();
          });
      }
    }

    function translate(word) {
      return new Promise((resolve) => {
        if (!extensionContextValid || !chrome.runtime?.id) {
          resolve({ ok: false, error: "extension context invalidated" });
          return;
        }
        const timeout = setTimeout(() => resolve({ ok: false, error: "timeout" }), 7000);
        const settings = getSettings();
        try {
          chrome.runtime.sendMessage(
            { type: "translate-one", word, from: settings.from, to: settings.to },
            (response) => {
              clearTimeout(timeout);
              const error = chrome.runtime.lastError?.message;
              if (/context invalidated/i.test(error || "")) extensionContextValid = false;
              resolve(response || { ok: false, error: error || "no response" });
            },
          );
        } catch (error) {
          clearTimeout(timeout);
          if (/context invalidated/i.test(String(error?.message || error)))
            extensionContextValid = false;
          resolve({ ok: false, error: String(error?.message || error) });
        }
      });
    }

    return { clear, enqueue, get, process };
  }

  return { create };
})();
