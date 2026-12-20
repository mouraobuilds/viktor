(() => {
  const DEFAULT_LOCALE = "en-US";
  const LOCALE_STORAGE_KEY = "viktorUiLocale";
  const AVAILABLE_LOCALES = Object.freeze([
    Object.freeze({ code: "en-US", nativeName: "English (United States)" }),
    Object.freeze({ code: "es-ES", nativeName: "Español (España)" }),
    Object.freeze({ code: "pt-BR", nativeName: "Português (Brasil)" }),
  ]);

  const isAvailableLocale = (locale) =>
    AVAILABLE_LOCALES.some((entry) => entry.code === locale);

  function getLocale() {
    const locale = chrome.i18n?.getUILanguage?.() || "en-US";
    return isAvailableLocale(locale) ? locale : DEFAULT_LOCALE;
  }

  async function getPreferredLocale() {
    try {
      const stored = await chrome.storage.local.get(LOCALE_STORAGE_KEY);
      if (isAvailableLocale(stored[LOCALE_STORAGE_KEY]))
        return stored[LOCALE_STORAGE_KEY];
      if (stored[LOCALE_STORAGE_KEY] != null)
        console.warn("Viktor ignored an unsupported saved UI locale");
    } catch (error) {
      console.warn("Viktor could not read the saved UI locale", error);
    }
    return getLocale();
  }

  async function loadPreferredUiCatalog() {
    return loadUiCatalog(await getPreferredLocale());
  }

  async function loadUiCatalog(locale = getLocale()) {
    const selectedLocale = isAvailableLocale(locale) ? locale : DEFAULT_LOCALE;
    const response = await fetch(
      chrome.runtime.getURL(`data/${selectedLocale}/ui.json`),
    );
    if (!response.ok)
      throw new Error(`Unable to load UI catalog (${response.status})`);
    const catalog = await response.json();
    if (!catalog || typeof catalog !== "object" || Array.isArray(catalog))
      throw new TypeError("Invalid UI catalog");
    return Object.freeze({ ...catalog, locale: selectedLocale });
  }

  function getMessage(catalog, key, substitutions = {}) {
    const value = key
      .split(".")
      .reduce((current, part) => current?.[part], catalog);
    if (typeof value !== "string")
      throw new Error(`Missing UI catalog key: ${key}`);
    return value.replace(
      /\{([A-Za-z][A-Za-z0-9_]*)\}/g,
      (placeholder, name) => {
        if (!Object.hasOwn(substitutions, name))
          throw new Error(`Missing UI substitution: ${name}`);
        return String(substitutions[name]);
      },
    );
  }

  globalThis.ViktorUiCatalog = Object.freeze({
    DEFAULT_LOCALE,
    LOCALE_STORAGE_KEY,
    AVAILABLE_LOCALES,
    getLocale,
    getPreferredLocale,
    loadUiCatalog,
    loadPreferredUiCatalog,
    getMessage,
  });
})();
