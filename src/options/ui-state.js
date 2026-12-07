globalThis.MTOptionsUiState = (() => {
  function apply(enabled, { body, settingsContent, stateText, accessibleText }) {
    body.classList.toggle("is-disabled", !enabled);
    settingsContent.inert = !enabled;
    settingsContent.setAttribute("aria-disabled", String(!enabled));
    stateText.textContent = enabled ? "Працює на Monkeytype" : "Призупинено";
    accessibleText.textContent = enabled
      ? "Розширення увімкнено"
      : "Розширення вимкнено";
  }

  return { apply };
})();
