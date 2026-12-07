globalThis.MTContentPopup = (() => {
  function create({ getSettings, getWordsRoot }) {
    const bubble = document.createElement("div");
    bubble.id = "mt-translation-bubble";
    bubble.setAttribute("role", "status");
    bubble.setAttribute("aria-live", "polite");
    bubble.innerHTML = '<div class="mt-primary"></div>';
    document.documentElement.appendChild(bubble);

    let anchor;
    let switchTimer;

    function show(record, result) {
      const identity = `${record.index}|${record.word}|${result.primary}`;
      const update = () => {
        bubble.dataset.identity = identity;
        bubble.querySelector(".mt-primary").textContent = result.primary;
        applyVisualSettings();
        applyTheme(record.element);
        position(record);
        requestAnimationFrame(() => bubble.classList.add("mt-show"));
      };

      clearTimeout(switchTimer);
      if (bubble.classList.contains("mt-show") && bubble.dataset.identity !== identity) {
        bubble.classList.remove("mt-show");
        switchTimer = setTimeout(update, 55);
      } else {
        update();
      }
    }

    function hide() {
      clearTimeout(switchTimer);
      bubble.classList.remove("mt-show");
      anchor = undefined;
    }

    function position(record) {
      const identity = `${record.index}|${record.word}`;
      if (anchor?.identity === identity) return;

      const settings = getSettings();
      const targetRect = record.element.getBoundingClientRect();
      const bubbleRect = bubble.getBoundingClientRect();
      const distance = clamp(settings.popupDistance, 2, 30, MT_DEFAULTS.popupDistance);
      const left = Math.min(
        window.innerWidth - bubbleRect.width - 8,
        Math.max(8, targetRect.left + targetRect.width / 2 - bubbleRect.width / 2),
      );
      const top = Math.max(8, targetRect.top - bubbleRect.height - distance);
      anchor = { identity, left, top };
      bubble.style.left = `${left}px`;
      bubble.style.top = `${top}px`;
    }

    function applyVisualSettings() {
      const settings = getSettings();
      const size = clamp(settings.fontSize, 14, 30, MT_DEFAULTS.fontSize);
      const style = ["normal", "bold", "italic"].includes(settings.textStyle)
        ? settings.textStyle
        : MT_DEFAULTS.textStyle;
      bubble.style.setProperty("--mt-font-size", `${size}px`);
      bubble.style.setProperty("--mt-font-weight", style === "bold" ? "700" : "400");
      bubble.style.setProperty("--mt-font-style", style === "italic" ? "italic" : "normal");
    }

    function applyTheme(target) {
      const settings = getSettings();
      const wordsRoot = getWordsRoot();
      const pageBackground = findBackground(target);
      const dark = luminance(pageBackground) < 0.5;
      const bubbleBackground = mix(
        pageBackground,
        dark ? [255, 255, 255] : [0, 0, 0],
        dark ? 0.1 : 0.07,
      );
      const typedLetter = wordsRoot?.querySelector(
        "[data-ui-state='typed'] letter, .word.typed letter.correct, letter.correct",
      );
      const themeText = getComputedStyle(document.documentElement).getPropertyValue("--text-color");
      const sampledText = parseColor(
        typedLetter ? getComputedStyle(typedLetter).color : themeText || getComputedStyle(target).color,
      );
      const text = contrast(sampledText, bubbleBackground) >= 3
        ? mix(sampledText, dark ? [255, 255, 255] : [0, 0, 0], 0.08)
        : dark ? [235, 235, 235] : [35, 35, 35];
      const finalBackground = parseHex(settings.popupBackground) || bubbleBackground;
      const finalText = parseHex(settings.popupText) || text;
      const sourceStyle = getComputedStyle(target.querySelector("letter") || target);

      bubble.style.setProperty("--mt-bg", rgb(finalBackground));
      bubble.style.setProperty("--mt-text", rgb(finalText));
      bubble.style.setProperty("--mt-border", rgb(mix(finalText, finalBackground, 0.82)));
      bubble.style.setProperty("--mt-font-family", sourceStyle.fontFamily);
    }

    function findBackground(element) {
      let current = element;
      while (current) {
        const color = parseColor(getComputedStyle(current).backgroundColor);
        if (color && color[3] > 0.05) return color.slice(0, 3);
        current = current.parentElement;
      }
      const themeBackground = getComputedStyle(document.documentElement).getPropertyValue("--bg-color");
      return themeBackground ? parseColor(themeBackground).slice(0, 3) : [30, 30, 30];
    }

    return { show, hide, refresh: applyVisualSettings };
  }

  function clamp(value, min, max, fallback) {
    return Math.min(max, Math.max(min, Number(value) || fallback));
  }

  function parseColor(value) {
    const match = String(value).match(/[\d.]+/g);
    if (!match || match.length < 3) return [220, 220, 220, 1];
    const values = match.map(Number);
    return [values[0], values[1], values[2], values[3] ?? 1];
  }

  function parseHex(value) {
    const match = String(value || "").match(/^#([\da-f]{6})$/i);
    if (!match) return undefined;
    return [0, 2, 4].map((offset) => Number.parseInt(match[1].slice(offset, offset + 2), 16));
  }

  function mix(a, b, amount) {
    return [0, 1, 2].map((i) => Math.round(a[i] * (1 - amount) + b[i] * amount));
  }

  function rgb(color) {
    return `rgb(${color[0]} ${color[1]} ${color[2]})`;
  }

  function luminance(color) {
    const channel = (value) => {
      const normalized = value / 255;
      return normalized <= 0.03928
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(color[0]) + 0.7152 * channel(color[1]) + 0.0722 * channel(color[2]);
  }

  function contrast(a, b) {
    const [bright, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (bright + 0.05) / (dark + 0.05);
  }

  return { create };
})();
