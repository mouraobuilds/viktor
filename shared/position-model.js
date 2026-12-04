(() => {
  const clamp = (value, min, max) =>
    Math.min(Math.max(value, min), Math.max(min, max));

  function toViewportPosition(
    position,
    width,
    height,
    viewportWidth,
    viewportHeight,
  ) {
    const left = clamp(position.left, 0, Math.max(0, viewportWidth - width));
    const top = clamp(position.top, 0, Math.max(0, viewportHeight - height));
    return {
      left: Math.round(left),
      top: Math.round(top),
      right: Math.max(0, viewportWidth - left - width),
      bottom: Math.max(0, viewportHeight - top - height),
    };
  }

  globalThis.ViktorPositionModel = { toViewportPosition };
})();
