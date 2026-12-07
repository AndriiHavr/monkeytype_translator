globalThis.MTThemeIcon = (() => {
  const ICON_SIZES = [16, 32];
  const iconCache = new Map();
  let sourceBitmapPromise;

  async function setForTab(tabId, themeColor) {
    if (!Number.isInteger(tabId)) return false;
    const color = parseThemeColor(themeColor);
    if (!color) return false;

    const cacheKey = color.join(",");
    let imageData = iconCache.get(cacheKey);
    if (!imageData) {
      imageData = await renderIconSet(color);
      iconCache.set(cacheKey, imageData);
    }

    await chrome.action.setIcon({ tabId, imageData });
    return true;
  }

  async function renderIconSet(color) {
    const source = await getSourceBitmap();
    const result = {};
    for (const size of ICON_SIZES) result[size] = renderSize(source, size, color);
    return result;
  }

  async function getSourceBitmap() {
    if (!sourceBitmapPromise) {
      sourceBitmapPromise = fetch(chrome.runtime.getURL("icons/favicon.png"))
        .then((response) => {
          if (!response.ok) throw new Error(`icon fetch failed: ${response.status}`);
          return response.blob();
        })
        .then(createImageBitmap);
      sourceBitmapPromise.catch(() => { sourceBitmapPromise = undefined; });
    }
    return sourceBitmapPromise;
  }

  function renderSize(source, size, color) {
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.clearRect(0, 0, size, size);

    const scale = Math.min(size / source.width, size / source.height);
    const width = source.width * scale;
    const height = source.height * scale;
    context.drawImage(source, (size - width) / 2, (size - height) / 2, width, height);

    const sourceImage = context.getImageData(0, 0, size, size);
    const tinted = tintYellowPixels(sourceImage.data, color);
    const output = context.createImageData(size, size);
    output.data.set(tinted);
    return output;
  }

  function tintYellowPixels(source, color) {
    const output = new Uint8ClampedArray(source.length);
    for (let index = 0; index < source.length; index += 4) {
      const red = source[index];
      const green = source[index + 1];
      const blue = source[index + 2];
      const alpha = source[index + 3];
      const yellowDifference = Math.max(0, Math.min(red, green) - blue);
      const saturationMask = Math.min(1, yellowDifference / 150);
      const brightnessMask = Math.min(1, (red + green) / 300);
      const mask = saturationMask * brightnessMask;

      output[index] = color[0];
      output[index + 1] = color[1];
      output[index + 2] = color[2];
      output[index + 3] = Math.round(alpha * mask);
    }
    return output;
  }

  function parseThemeColor(value) {
    const input = String(value || "").trim();
    const shortHex = input.match(/^#([\da-f])([\da-f])([\da-f])$/i);
    if (shortHex) return shortHex.slice(1).map((part) => Number.parseInt(part + part, 16));

    const hex = input.match(/^#([\da-f]{6})$/i);
    if (hex) return [0, 2, 4].map((offset) => Number.parseInt(hex[1].slice(offset, offset + 2), 16));

    const rgb = input.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (!rgb) return undefined;
    return rgb.slice(1, 4).map((part) => Math.min(255, Math.max(0, Math.round(Number(part)))));
  }

  return { parseThemeColor, setForTab, tintYellowPixels };
})();
