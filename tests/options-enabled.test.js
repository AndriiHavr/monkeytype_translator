const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadUiState() {
  const context = {};
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, "..", "src", "options", "ui-state.js"), "utf8");
  vm.runInContext(source, context, { filename: "src/options/ui-state.js" });
  return context.MTOptionsUiState;
}

function createElements() {
  const classes = new Set();
  const attributes = new Map();
  return {
    classes,
    attributes,
    body: {
      classList: {
        toggle(name, enabled) {
          if (enabled) classes.add(name);
          else classes.delete(name);
        },
      },
    },
    settingsContent: {
      inert: false,
      setAttribute: (name, value) => attributes.set(name, value),
    },
    stateText: { textContent: "" },
    accessibleText: { textContent: "" },
  };
}

const english = {
  stateWorking: "Active on Monkeytype",
  statePaused: "Paused",
  extensionEnabled: "Extension enabled",
  extensionDisabled: "Extension disabled",
};
const translate = (key) => english[key];

test("disabled menu is visually muted and actually non-interactive", () => {
  const uiState = loadUiState();
  const elements = createElements();

  uiState.apply(false, elements, translate);

  assert.equal(elements.settingsContent.inert, true);
  assert.equal(elements.attributes.get("aria-disabled"), "true");
  assert.equal(elements.classes.has("is-disabled"), true);
  assert.equal(elements.stateText.textContent, "Paused");
  assert.equal(elements.accessibleText.textContent, "Extension disabled");
});

test("enabling the menu restores interaction", () => {
  const uiState = loadUiState();
  const elements = createElements();
  uiState.apply(false, elements, translate);

  uiState.apply(true, elements, translate);

  assert.equal(elements.settingsContent.inert, false);
  assert.equal(elements.attributes.get("aria-disabled"), "false");
  assert.equal(elements.classes.has("is-disabled"), false);
  assert.equal(elements.stateText.textContent, "Active on Monkeytype");
  assert.equal(elements.accessibleText.textContent, "Extension enabled");
});
