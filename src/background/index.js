importScripts(
  "../shared/defaults.js",
  "../data/core-dictionary.js",
  "cache.js",
  "translator.js",
);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "translate-one") return;
  MTTranslator.translateOne(message.word, message.from, message.to)
    .then((result) => sendResponse({ ok: true, ...result }))
    .catch((error) => sendResponse({ ok: false, error: MTTranslator.describeError(error) }));
  return true;
});
