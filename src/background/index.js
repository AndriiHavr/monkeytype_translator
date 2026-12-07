importScripts(
  "../shared/defaults.js",
  "../data/core-dictionary.js",
  "cache.js",
  "translator.js",
  "theme-icon.js",
);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "translate-one") {
    MTTranslator.translateOne(message.word, message.from, message.to)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error) => sendResponse({ ok: false, error: MTTranslator.describeError(error) }));
    return true;
  }

  if (message?.type === "sync-theme-icon") {
    MTThemeIcon.setForTab(sender.tab?.id, message.mainColor)
      .then((updated) => sendResponse({ ok: true, updated }))
      .catch(() => sendResponse({ ok: true, updated: false }));
    return true;
  }
});
