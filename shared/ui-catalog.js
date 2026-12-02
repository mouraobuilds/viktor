(() => {
  const LOCALE_PATTERN = /^[a-z]{2}-[A-Z]{2}$/;

  function getLocale() {
    const locale = chrome.i18n?.getUILanguage?.() || 'en-US';
    return LOCALE_PATTERN.test(locale) ? locale : 'en-US';
  }

  async function loadUiCatalog(locale = getLocale()) {
    const selectedLocale = LOCALE_PATTERN.test(locale) ? locale : 'en-US';
    const response = await fetch(chrome.runtime.getURL(`data/${selectedLocale}/ui.json`));
    if (!response.ok) throw new Error(`Unable to load UI catalog (${response.status})`);
    const catalog = await response.json();
    if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) throw new TypeError('Invalid UI catalog');
    return Object.freeze(catalog);
  }

  function getMessage(catalog, key, substitutions = {}) {
    const value = key.split('.').reduce((current, part) => current?.[part], catalog);
    if (typeof value !== 'string') throw new Error(`Missing UI catalog key: ${key}`);
    return value.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (placeholder, name) => {
      if (!Object.hasOwn(substitutions, name)) throw new Error(`Missing UI substitution: ${name}`);
      return String(substitutions[name]);
    });
  }

  globalThis.ViktorUiCatalog = Object.freeze({ getLocale, loadUiCatalog, getMessage });
})();