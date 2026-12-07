const WORD_SELECTOR = ".word, [data-ui-element='word']";
const ACTIVE_SELECTOR =
  ".word.active, [data-ui-element='word'][data-ui-active]";

let settings = { ...MT_DEFAULTS };
let wordsRoot;
let wordsObserver;
let activeIndex = 0;
let previousActiveIndex = 0;
let activeRecord;
let scanFrame;
let lastThemeSignature;
const wordRecords = new Map();
const popup = MTContentPopup.create({
  getSettings: () => settings,
  getWordsRoot: () => wordsRoot,
});
const translationQueue = MTTranslationQueue.create({
  getSettings: () => settings,
  getActiveRecord: () => activeRecord,
  getActiveIndex: () => activeIndex,
  onResult: showActiveResult,
  scheduleScan,
});

init().catch(console.error);

async function init() {
  const stored = await chrome.storage.local.get("settings");
  settings = { ...MT_DEFAULTS, ...(stored.settings || {}) };
  applyEnabledState();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.settings) return;
    const previousSettings = settings;
    settings = { ...MT_DEFAULTS, ...(changes.settings.newValue || {}) };
    if (
      previousSettings.from !== settings.from ||
      previousSettings.to !== settings.to
    ) {
      translationQueue.clear();
    }
    popup.refresh();
    applyEnabledState();
    scheduleScan();
  });

  const pageObserver = new MutationObserver(ensureWordsRoot);
  pageObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  const themeObserver = new MutationObserver(scheduleScan);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style"],
  });
  if (document.head) {
    themeObserver.observe(document.head, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ["href"],
    });
  }
  ensureWordsRoot();
  popup.refresh();
}

function applyEnabledState() {
  document.documentElement.dataset.mtTranslateEnabled = String(settings.enabled);
  if (settings.enabled) return;
  translationQueue.clear();
  popup.hide();
}

function ensureWordsRoot() {
  const nextRoot = document.querySelector("#words");
  if (!nextRoot || nextRoot === wordsRoot) return;
  wordsObserver?.disconnect();
  wordsRoot = nextRoot;
  wordsObserver = new MutationObserver(scheduleScan);
  wordsObserver.observe(wordsRoot, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "data-ui-active", "data-ui-state"],
  });
  scheduleScan();
}

function scheduleScan() {
  if (scanFrame) return;
  scanFrame = requestAnimationFrame(() => {
    scanFrame = undefined;
    scanWords();
  });
}

function scanWords() {
  if (!wordsRoot?.isConnected) return ensureWordsRoot();
  syncSiteTheme();
  if (!settings.enabled) {
    popup.hide();
    return;
  }
  wordRecords.clear();
  const elements = [...wordsRoot.querySelectorAll(WORD_SELECTOR)];
  elements.forEach((element, position) => {
    const index = Number.parseInt(element.dataset.wordindex ?? position, 10);
    const word = normalizeWord(readWord(element));
    if (word) wordRecords.set(index, { index, word, element });
  });

  const activeElement = wordsRoot.querySelector(ACTIVE_SELECTOR);
  activeRecord = activeElement
    ? [...wordRecords.values()].find(
        (record) => record.element === activeElement,
      )
    : undefined;

  if (!activeRecord) {
    popup.hide();
    return;
  }

  previousActiveIndex = activeIndex;
  activeIndex = activeRecord.index;
  if (activeIndex === 0 && previousActiveIndex > 0) {
    translationQueue.clear();
  }

  for (const record of wordRecords.values()) translationQueue.enqueue(record);
  showActiveResult();
  translationQueue.process();
}

function syncSiteTheme() {
  const style = getComputedStyle(document.documentElement);
  const siteTheme = {
    background: style.getPropertyValue("--bg-color").trim(),
    main: style.getPropertyValue("--main-color").trim(),
    sub: style.getPropertyValue("--sub-color").trim(),
    text: style.getPropertyValue("--text-color").trim(),
  };
  const signature = JSON.stringify(siteTheme);
  if (signature === lastThemeSignature || !siteTheme.background || !siteTheme.main) return;
  lastThemeSignature = signature;
  chrome.storage.local.set({ siteTheme }).catch(() => {});
  syncThemeIcon(siteTheme.main);
}

function syncThemeIcon(mainColor) {
  try {
    chrome.runtime.sendMessage({ type: "sync-theme-icon", mainColor }, () => {
      void chrome.runtime.lastError;
    });
  } catch {
    // The default manifest icon remains active if the extension was reloaded.
  }
}

function showActiveResult() {
  if (!settings.enabled) return popup.hide();
  if (!activeRecord?.element.isConnected) return popup.hide();
  const result = translationQueue.get(activeRecord.word);
  if (!result?.primary) return popup.hide();
  popup.show(activeRecord, result);
}

function readWord(element) {
  const letters = [...element.querySelectorAll("letter")];
  return letters.length
    ? letters
        .map((letter) => letter.dataset.char ?? letter.textContent ?? "")
        .join("")
    : element.textContent || "";
}

function normalizeWord(input) {
  return String(input || "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}'’-]+$/gu, "")
    .trim();
}

