const fromEl = document.querySelector("#from");
const toEl = document.querySelector("#to");
const enabledEl = document.querySelector("#enabled");
const extensionStateEl = document.querySelector("#extensionState");
const swapLanguagesEl = document.querySelector("#swapLanguages");
const prepareEl = document.querySelector("#prepare");
const statusEl = document.querySelector("#status");
const statusDotEl = document.querySelector("#statusDot");
const progressEl = document.querySelector("#progress");
const fontSizeEl = document.querySelector("#fontSize");
const fontSizeValueEl = document.querySelector("#fontSizeValue");
const popupDistanceEl = document.querySelector("#popupDistance");
const popupDistanceValueEl = document.querySelector("#popupDistanceValue");
const backgroundEl = document.querySelector("#popupBackground");
const textEl = document.querySelector("#popupText");
const resetAppearanceEl = document.querySelector("#resetAppearance");
const settingsContentEl = document.querySelector("#settingsContent");
const enabledA11yEl = document.querySelector("#enabledA11y");
const textStyleEls = [...document.querySelectorAll("[data-text-style]")];

let settings = { ...MT_DEFAULTS };
let siteTheme = {};

init().catch(showError);

async function init() {
  MTI18n.apply();
  const stored = await chrome.storage.local.get(["settings", "siteTheme"]);
  settings = { ...MT_DEFAULTS, ...(stored.settings || {}) };
  siteTheme = stored.siteTheme || {};
  applySiteTheme(siteTheme);
  syncControls();
  bindEvents();
  await refreshStatus();
}

function bindEvents() {
  enabledEl.addEventListener("change", async () => {
    await saveSettings({ enabled: enabledEl.checked });
    updateEnabledState();
    await refreshStatus();
  });
  fromEl.addEventListener("change", saveAndRefresh);
  toEl.addEventListener("change", saveAndRefresh);
  swapLanguagesEl.addEventListener("click", async () => {
    const from = fromEl.value;
    fromEl.value = toEl.value;
    toEl.value = from;
    await saveAndRefresh();
  });
  prepareEl.addEventListener("click", prepareTranslator);
  fontSizeEl.addEventListener("input", () => {
    fontSizeValueEl.value = `${fontSizeEl.value} px`;
    updateRangeProgress(fontSizeEl);
    void saveSettings({ fontSize: Number(fontSizeEl.value) });
  });
  popupDistanceEl.addEventListener("input", () => {
    popupDistanceValueEl.value = `${popupDistanceEl.value} px`;
    updateRangeProgress(popupDistanceEl);
    void saveSettings({ popupDistance: Number(popupDistanceEl.value) });
  });
  backgroundEl.addEventListener("input", () => saveSettings({ popupBackground: backgroundEl.value }));
  textEl.addEventListener("input", () => saveSettings({ popupText: textEl.value }));
  textStyleEls.forEach((button) => button.addEventListener("click", async () => {
    await saveSettings({ textStyle: button.dataset.textStyle });
    updateTextStyle();
  }));
  resetAppearanceEl.addEventListener("click", async () => {
    await saveSettings({ popupBackground: null, popupText: null, textStyle: MT_DEFAULTS.textStyle });
    setThemeSwatches();
    updateTextStyle();
  });
}

function syncControls() {
  enabledEl.checked = settings.enabled;
  fromEl.value = settings.from;
  toEl.value = settings.to;
  fontSizeEl.value = settings.fontSize;
  fontSizeValueEl.value = `${settings.fontSize} px`;
  popupDistanceEl.value = settings.popupDistance;
  popupDistanceValueEl.value = `${settings.popupDistance} px`;
  if (settings.popupBackground) backgroundEl.value = settings.popupBackground;
  if (settings.popupText) textEl.value = settings.popupText;
  if (!settings.popupBackground || !settings.popupText) setThemeSwatches();
  updateRangeProgress(fontSizeEl);
  updateRangeProgress(popupDistanceEl);
  updateTextStyle();
  updateEnabledState();
}

function setThemeSwatches() {
  if (!settings.popupBackground && /^#[\da-f]{6}$/i.test(siteTheme.background || ""))
    backgroundEl.value = siteTheme.background;
  if (!settings.popupText && /^#[\da-f]{6}$/i.test(siteTheme.text || ""))
    textEl.value = siteTheme.text;
}

function updateEnabledState() {
  MTOptionsUiState.apply(settings.enabled, {
    body: document.body,
    settingsContent: settingsContentEl,
    stateText: extensionStateEl,
    accessibleText: enabledA11yEl,
  }, MTI18n.translate);
}

function updateTextStyle() {
  textStyleEls.forEach((button) => {
    const active = button.dataset.textStyle === settings.textStyle;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function updateRangeProgress(element) {
  const min = Number(element.min);
  const max = Number(element.max);
  const progress = ((Number(element.value) - min) / (max - min)) * 100;
  element.style.setProperty("--range-progress", `${progress}%`);
}

function applySiteTheme(theme) {
  if (!theme) return;
  const root = document.documentElement.style;
  if (isCssColor(theme.background)) root.setProperty("--bg", theme.background);
  if (isCssColor(theme.main)) root.setProperty("--main", theme.main);
  if (isCssColor(theme.sub)) root.setProperty("--sub", theme.sub);
  if (isCssColor(theme.text)) root.setProperty("--text", theme.text);
}

function isCssColor(value) {
  return typeof value === "string" && value.length < 64 && CSS.supports("color", value);
}

async function saveAndRefresh() {
  await saveSettings({ from: fromEl.value, to: toEl.value });
  await refreshStatus();
}

async function saveSettings(update) {
  settings = { ...settings, ...update };
  await chrome.storage.local.set({ settings });
}

function currentLanguages() {
  return { sourceLanguage: fromEl.value, targetLanguage: toEl.value };
}

async function refreshStatus() {
  progressEl.style.width = "0";
  statusDotEl.className = "status-dot";
  if (!settings.enabled) {
    statusEl.textContent = MTI18n.translate("pausedStatus");
    prepareEl.disabled = true;
    return;
  }
  if (!("Translator" in self)) {
    setStatus(MTI18n.translate("chromeRequired"), "error");
    prepareEl.disabled = true;
    return;
  }
  const languages = currentLanguages();
  if (languages.sourceLanguage === languages.targetLanguage) {
    setStatus(MTI18n.translate("chooseDifferentLanguages"), "error");
    prepareEl.disabled = true;
    return;
  }
  prepareEl.disabled = false;
  const availability = await Translator.availability(languages);
  if (availability === "available") {
    setStatus(MTI18n.translate("readyStatus"), "ready");
    prepareEl.textContent = MTI18n.translate("doneButton");
    prepareEl.disabled = true;
  } else {
    setStatus(MTI18n.translate("languagePackRequired"));
    prepareEl.textContent = MTI18n.translate("prepareButton");
  }
}

async function prepareTranslator() {
  prepareEl.disabled = true;
  setStatus(MTI18n.translate("preparingStatus"));
  try {
    const translator = await Translator.create({
      ...currentLanguages(),
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => {
          const percent = Math.round(event.loaded * 100);
          progressEl.style.width = `${percent}%`;
          setStatus(MTI18n.translate("downloadingStatus", [String(percent)]));
        });
      },
    });
    translator.destroy?.();
    progressEl.style.width = "100%";
    setStatus(MTI18n.translate("readyStatus"), "ready");
    prepareEl.textContent = MTI18n.translate("doneButton");
  } catch (error) {
    showError(error);
    prepareEl.disabled = false;
  }
}

function setStatus(message, state) {
  statusEl.textContent = message;
  statusDotEl.className = `status-dot${state ? ` is-${state}` : ""}`;
}

function showError(error) {
  setStatus(MTI18n.translate("errorStatus", [String(error?.message || error)]), "error");
}
