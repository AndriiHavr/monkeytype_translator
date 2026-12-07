globalThis.MTI18n = (() => {
  function translate(key, substitutions) {
    return chrome.i18n.getMessage(key, substitutions) || key;
  }

  function apply(root = document) {
    const uiLanguage = chrome.i18n.getUILanguage?.();
    if (root.documentElement && uiLanguage) root.documentElement.lang = uiLanguage;
    root.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = translate(element.dataset.i18n);
    });
    root.querySelectorAll("[data-i18n-title]").forEach((element) => {
      element.title = translate(element.dataset.i18nTitle);
    });
    root.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
      element.setAttribute("aria-label", translate(element.dataset.i18nAriaLabel));
    });
  }

  return { apply, translate };
})();
