const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function createHarness(initialSettings = { enabled: true }) {
  let storageListener;
  const calls = { clear: 0, hide: 0 };
  const documentElement = { dataset: {} };
  const context = {
    console,
    setTimeout,
    clearTimeout,
    MT_DEFAULTS: {
      enabled: true,
      from: "en",
      to: "uk",
      urgentWindow: 20,
      fontSize: 18,
      popupDistance: 9,
      popupBackground: null,
      popupText: null,
      textStyle: "bold",
    },
    MTContentPopup: {
      create: () => ({
        hide: () => { calls.hide += 1; },
        refresh: () => {},
        show: () => {},
      }),
    },
    MTTranslationQueue: {
      create: () => ({
        clear: () => { calls.clear += 1; },
        enqueue: () => {},
        get: () => undefined,
        process: () => {},
      }),
    },
    chrome: {
      storage: {
        local: {
          get: async () => ({ settings: initialSettings }),
          set: async () => {},
        },
        onChanged: {
          addListener: (listener) => { storageListener = listener; },
        },
      },
    },
    document: {
      documentElement,
      querySelector: () => null,
    },
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame: (callback) => { callback(); return 1; },
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
  };
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, "..", "src", "content", "index.js"), "utf8");
  vm.runInContext(source, context, { filename: "src/content/index.js" });
  return {
    calls,
    documentElement,
    ready: () => new Promise((resolve) => setImmediate(resolve)),
    changeSettings: (settings) => storageListener(
      { settings: { newValue: settings } },
      "local",
    ),
  };
}

test("disabling the extension clears translations and hard-hides the bubble", async () => {
  const harness = createHarness({ enabled: true });
  await harness.ready();

  harness.changeSettings({ enabled: false, from: "en", to: "uk" });

  assert.equal(harness.documentElement.dataset.mtTranslateEnabled, "false");
  assert.equal(harness.calls.clear, 1);
  assert.equal(harness.calls.hide, 1);
});

test("an initially disabled extension starts with the bubble hidden", async () => {
  const harness = createHarness({ enabled: false });
  await harness.ready();

  assert.equal(harness.documentElement.dataset.mtTranslateEnabled, "false");
  assert.equal(harness.calls.clear, 1);
  assert.equal(harness.calls.hide, 1);
});
