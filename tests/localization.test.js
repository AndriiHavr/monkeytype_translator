const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const locales = ["en", "uk", "de", "fr", "es", "pl"];

function readJson(...parts) {
  return JSON.parse(fs.readFileSync(path.join(root, ...parts), "utf8"));
}

test("manifest uses English as the default Chrome locale", () => {
  const manifest = readJson("manifest.json");

  assert.equal(manifest.default_locale, "en");
  assert.equal(manifest.name, "__MSG_extensionName__");
  assert.equal(manifest.description, "__MSG_extensionDescription__");
  assert.equal(manifest.action.default_title, "__MSG_extensionName__");
});

test("all supported locales contain the complete English message set", () => {
  const english = readJson("_locales", "en", "messages.json");
  const expectedKeys = Object.keys(english).sort();

  for (const locale of locales) {
    const messages = readJson("_locales", locale, "messages.json");
    assert.deepEqual(Object.keys(messages).sort(), expectedKeys, `${locale} has a different message set`);
    for (const [key, value] of Object.entries(messages)) {
      assert.equal(typeof value.message, "string", `${locale}.${key} must be text`);
      assert.ok(value.message.trim(), `${locale}.${key} must not be empty`);
    }
  }
});

test("the menu localizer uses Chrome i18n and supports substitutions", () => {
  const calls = [];
  const context = {
    chrome: {
      i18n: {
        getMessage(key, substitutions) {
          calls.push([key, substitutions]);
          return key === "downloadingStatus" ? `Pobieranie: ${substitutions[0]}%` : "";
        },
      },
    },
  };
  vm.createContext(context);
  const source = fs.readFileSync(path.join(root, "src", "options", "i18n.js"), "utf8");
  vm.runInContext(source, context, { filename: "src/options/i18n.js" });

  assert.equal(context.MTI18n.translate("downloadingStatus", ["42"]), "Pobieranie: 42%");
  assert.equal(context.MTI18n.translate("missingKey"), "missingKey");
  assert.deepEqual(calls[0], ["downloadingStatus", ["42"]]);
});
