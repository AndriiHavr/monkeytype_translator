globalThis.MTOptionsUiState = (() => {
  function apply(enabled, { body, settingsContent, stateText, accessibleText }, translate = (key) => key) {
    body.classList.toggle("is-disabled", !enabled);
    settingsContent.inert = !enabled;
    settingsContent.setAttribute("aria-disabled", String(!enabled));
    stateText.textContent = translate(enabled ? "stateWorking" : "statePaused");
    accessibleText.textContent = translate(enabled ? "extensionEnabled" : "extensionDisabled");
  }

  return { apply };
})();
