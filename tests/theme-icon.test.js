const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadThemeIcon() {
  const context = { Uint8ClampedArray };
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, "..", "src", "background", "theme-icon.js"), "utf8");
  vm.runInContext(source, context, { filename: "src/background/theme-icon.js" });
  return context.MTThemeIcon;
}

test("theme colors accept Monkeytype hex and rgb values", () => {
  const icon = loadThemeIcon();
  assert.deepEqual([...icon.parseThemeColor("#e2b714")], [226, 183, 20]);
  assert.deepEqual([...icon.parseThemeColor("#0f0")], [0, 255, 0]);
  assert.deepEqual([...icon.parseThemeColor("rgb(12, 34, 56)")], [12, 34, 56]);
  assert.equal(icon.parseThemeColor("not-a-color"), undefined);
});

test("yellow icon pixels are tinted while dark background becomes transparent", () => {
  const icon = loadThemeIcon();
  const source = new Uint8ClampedArray([
    255, 210, 0, 255,
    20, 20, 24, 255,
  ]);

  const output = icon.tintYellowPixels(source, [0, 255, 0]);

  assert.deepEqual([...output.slice(0, 3)], [0, 255, 0]);
  assert.ok(output[3] > 200);
  assert.equal(output[7], 0);
});
