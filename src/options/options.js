const fromEl = document.querySelector("#from");
const toEl = document.querySelector("#to");
const prepareEl = document.querySelector("#prepare");
const statusEl = document.querySelector("#status");
const progressEl = document.querySelector("#progress");
const fontSizeEl = document.querySelector("#fontSize");
const fontSizeValueEl = document.querySelector("#fontSizeValue");
const popupDistanceEl = document.querySelector("#popupDistance");
const popupDistanceValueEl = document.querySelector("#popupDistanceValue");
const backgroundEl = document.querySelector("#popupBackground");
const textEl = document.querySelector("#popupText");
const textStyleEl = document.querySelector("#textStyle");
const resetBackgroundEl = document.querySelector("#resetBackground");
const resetTextEl = document.querySelector("#resetText");
let settings = { ...MT_DEFAULTS };

init().catch(showError);

async function init() {
  const stored = await chrome.storage.local.get("settings");
  settings = { ...MT_DEFAULTS, ...(stored.settings || {}) };
  fromEl.value = settings.from;
  toEl.value = settings.to;
  fontSizeEl.value = settings.fontSize;
  fontSizeValueEl.value = `${settings.fontSize} px`;
  popupDistanceEl.value = settings.popupDistance;
  popupDistanceValueEl.value = `${settings.popupDistance} px`;
  if (settings.popupBackground) backgroundEl.value = settings.popupBackground;
  if (settings.popupText) textEl.value = settings.popupText;
  textStyleEl.value = settings.textStyle;
  updateColorControls();
  fromEl.addEventListener("change", saveAndRefresh);
  toEl.addEventListener("change", saveAndRefresh);
  prepareEl.addEventListener("click", prepareTranslator);
  fontSizeEl.addEventListener("input", () => {
    fontSizeValueEl.value = `${fontSizeEl.value} px`;
    void saveSettings({ fontSize: Number(fontSizeEl.value) });
  });
  popupDistanceEl.addEventListener("input", () => {
    popupDistanceValueEl.value = `${popupDistanceEl.value} px`;
    void saveSettings({ popupDistance: Number(popupDistanceEl.value) });
  });
  backgroundEl.addEventListener("input", () => saveSettings({ popupBackground: backgroundEl.value }));
  textEl.addEventListener("input", () => saveSettings({ popupText: textEl.value }));
  textStyleEl.addEventListener("change", () => saveSettings({ textStyle: textStyleEl.value }));
  resetBackgroundEl.addEventListener("click", () => saveSettings({ popupBackground: null }));
  resetTextEl.addEventListener("click", () => saveSettings({ popupText: null }));
  await refreshStatus();
}

async function saveAndRefresh() {
  await saveSettings({ from: fromEl.value, to: toEl.value });
  await refreshStatus();
}

function currentSettings() { return { ...settings, from: fromEl.value, to: toEl.value }; }

async function saveSettings(update) {
  settings = { ...settings, ...update };
  await chrome.storage.local.set({ settings });
  updateColorControls();
}

function updateColorControls() {
  resetBackgroundEl.textContent = settings.popupBackground ? "Повернути колір із теми" : "Використовується колір із теми";
  resetTextEl.textContent = settings.popupText ? "Повернути колір із теми" : "Використовується колір із теми";
  resetBackgroundEl.disabled = !settings.popupBackground;
  resetTextEl.disabled = !settings.popupText;
}

async function refreshStatus() {
  progressEl.style.width = "0";
  if (!("Translator" in self)) {
    statusEl.textContent = "Потрібен Google Chrome 138 або новіший.";
    prepareEl.disabled = true;
    return;
  }
  const settings = currentSettings();
  if (settings.from === settings.to) {
    statusEl.textContent = "Оберіть різні мови.";
    prepareEl.disabled = true;
    return;
  }
  prepareEl.disabled = false;
  const availability = await Translator.availability({ sourceLanguage: settings.from, targetLanguage: settings.to });
  statusEl.textContent = availability === "available"
    ? "Локальний перекладач готовий."
    : "Мовний пакет ще потрібно підготувати.";
}

async function prepareTranslator() {
  await saveAndRefresh();
  prepareEl.disabled = true;
  statusEl.textContent = "Підготовка мовного пакета…";
  try {
    const settings = currentSettings();
    const translator = await Translator.create({
      sourceLanguage: settings.from,
      targetLanguage: settings.to,
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => {
          const percent = Math.round(event.loaded * 100);
          progressEl.style.width = `${percent}%`;
          statusEl.textContent = `Завантаження мовного пакета: ${percent}%`;
        });
      }
    });
    translator.destroy?.();
    progressEl.style.width = "100%";
    statusEl.textContent = "Локальний перекладач готовий.";
  } catch (error) {
    showError(error);
  } finally {
    prepareEl.disabled = false;
  }
}

function showError(error) {
  statusEl.textContent = `Не вдалося підготувати перекладач: ${error?.message || error}`;
}
