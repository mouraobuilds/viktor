(() => {
  const URLConstructor = globalThis.URL;
  function isSameDocument(currentUrl, destination) {
    return (
      destination.origin === currentUrl.origin &&
      destination.pathname === currentUrl.pathname &&
      destination.search === currentUrl.search
    );
  }

  function parseUrl(value, base) {
    try {
      return new URLConstructor(value || base, base);
    } catch {
      return null;
    }
  }

  function shouldBlockLink({
    currentUrl,
    href,
    target,
    download,
    button = 0,
    ctrlKey,
    metaKey,
    shiftKey,
    altKey,
  }) {
    if (
      download ||
      (target && target.toLowerCase() !== "_self") ||
      button !== 0 ||
      ctrlKey ||
      metaKey ||
      shiftKey ||
      altKey
    )
      return false;
    const current = parseUrl(currentUrl);
    const destination = current && parseUrl(href || current.href, current.href);
    if (!current || !destination) return false;
    if (!["http:", "https:"].includes(destination.protocol)) return false;
    return (
      destination.origin !== current.origin ||
      !isSameDocument(current, destination)
    );
  }

  function shouldBlockForm({
    currentUrl,
    action,
    target,
    submitterAction,
    submitterTarget,
  }) {
    const effectiveTarget = submitterTarget || target;
    if (effectiveTarget && effectiveTarget.toLowerCase() !== "_self")
      return false;
    const current = parseUrl(currentUrl);
    const destination =
      current &&
      parseUrl(submitterAction || action || current.href, current.href);
    if (
      !current ||
      !destination ||
      !["http:", "https:"].includes(destination.protocol)
    )
      return false;
    return (
      destination.origin !== current.origin ||
      !isSameDocument(current, destination)
    );
  }

  globalThis.ViktorNavigationPolicy = { shouldBlockLink, shouldBlockForm };
})();
