globalThis.MTTranslator = (() => {
  const memoryCache = new Map();
  const translators = new Map();

  async function translateOne(input, from = MT_DEFAULTS.from, to = MT_DEFAULTS.to) {
    const word = normalizeWord(input);
    if (!word) throw new Error("empty word");
    if (from === to) return { primary: word, source: "identity" };

    const core = from === "en" && to === "uk" ? MT_CORE_DICTIONARY[word] : undefined;
    if (core) return { primary: core.primary, source: "core" };

    const key = `${from}|${to}|${word}`;
    const hot = memoryCache.get(key);
    if (hot) return { ...hot, source: "memory" };

    const stored = await MTTranslationCache.get(key).catch(() => undefined);
    if (stored) {
      memoryCache.set(key, stored);
      return { ...stored, source: "indexeddb" };
    }

    const translator = await getTranslator(from, to);
    const primary = String(await translator.translate(word)).trim();
    if (!primary) throw new Error("empty translation");
    const result = { primary };
    memoryCache.set(key, result);
    MTTranslationCache.put(key, result).catch(() => {});
    return { ...result, source: "translator" };
  }

  async function getTranslator(from, to) {
    if (typeof Translator === "undefined") throw new Error("translator unavailable");
    const key = `${from}|${to}`;
    if (!translators.has(key)) {
      const availability = await Translator.availability({ sourceLanguage: from, targetLanguage: to });
      if (availability !== "available") throw new Error("language pack not ready");
      translators.set(key, Translator.create({ sourceLanguage: from, targetLanguage: to }));
    }
    try {
      return await translators.get(key);
    } catch (error) {
      translators.delete(key);
      throw error;
    }
  }

  function normalizeWord(input) {
    return String(input || "").normalize("NFKC").toLocaleLowerCase()
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}'’-]+$/gu, "").trim();
  }

  function describeError(error) {
    const message = String(error?.message || error);
    if (/translator unavailable/i.test(message)) return "Потрібен Chrome 138 або новіший.";
    if (/download|language pack|network/i.test(message))
      return "Спочатку підготуйте мовний пакет у меню розширення.";
    return message;
  }

  return { translateOne, describeError };
})();
