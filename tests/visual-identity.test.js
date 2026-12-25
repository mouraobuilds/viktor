const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const floating = fs.readFileSync(
  path.join(root, "content", "floating.js"),
  "utf8",
);
const css = fs.readFileSync(path.join(root, "content", "floating.css"), "utf8");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
);

test("floating mascot uses the approved ready and locked SVG assets", () => {
  assert.match(
    floating,
    /assets\/icon-\$\{session \? "locked" : "ready"\}\.svg/,
  );
  for (const state of ["ready", "locked"]) {
    const resource = `assets/icon-${state}.svg`;
    assert.ok(fs.existsSync(path.join(root, resource)), `${resource} exists`);
    assert.ok(
      manifest.web_accessible_resources.some((entry) =>
        entry.resources.includes(resource),
      ),
    );
  }
  assert.match(floating, /mascot\.alt = ""/);
  assert.match(floating, /mascot\.draggable = false/);
  assert.match(floating, /mascot\.setAttribute\("aria-hidden", "true"\)/);
});

test("floating interface follows the documented typography, palette, and square-corner system", () => {
  assert.match(css, /--viktor-font:\s*"Roboto Mono",\s*monospace/);
  assert.match(css, /--viktor-color-background:\s*#0a0a0a/i);
  assert.match(css, /--viktor-color-secondary:\s*#141414/i);
  assert.match(css, /--viktor-color-elevated:\s*#1c1c1c/i);
  assert.match(css, /--viktor-color-locked:\s*#e53935/i);
  for (const [, radius] of css.matchAll(/border-radius\s*:\s*([^;]+);/gi)) {
    assert.equal(radius.trim(), "0", "all interface corners remain square");
  }
  for (const [, family] of css.matchAll(/font-family\s*:\s*([^;]+);/gi)) {
    assert.equal(
      family.trim(),
      "var(--viktor-font)",
      "all interface text uses the brand font",
    );
  }
});

test("floating mascot has a white ready border and Viktor red locked border", () => {
  assert.match(
    css,
    /#viktor-head\s*\{[^}]*border:\s*1px solid var\(--viktor-color-white\)/s,
  );
  assert.match(
    css,
    /#viktor-head\.is-locked\s*\{\s*border-color:\s*var\(--viktor-color-locked\)/,
  );
});

test("panel separates locked-state messages and unlock controls with consistent spacing", () => {
  assert.match(
    css,
    /#viktor-panel #viktor-message\s*\{\s*margin-bottom:\s*var\(--viktor-space-6\)/,
  );
  assert.match(
    css,
    /#viktor-panel \.viktor-clock\s*\{[^}]*margin:\s*var\(--viktor-space-5\) 0 var\(--viktor-space-3\)/s,
  );
  assert.match(
    css,
    /#viktor-panel \.viktor-hint\s*\{\s*margin-top:\s*var\(--viktor-space-5\)/,
  );
  assert.match(css, /#viktor-panel \.viktor-secondary\s*\{\s*display:\s*block/);
});

test("panel subtitles and mode descriptions have breathing room", () => {
  assert.match(
    css,
    /#viktor-panel small\s*\{\s*display:\s*block;\s*margin-top:\s*var\(--viktor-space-2\)/,
  );
  assert.match(
    css,
    /#viktor-panel \.viktor-option small\s*\{\s*margin-top:\s*var\(--viktor-space-2\)/,
  );
});

test("panel header uses angular decorative SVGs and retains accessible button names", () => {
  assert.doesNotMatch(floating, /[⚙×]/);
  assert.match(
    floating,
    /id="viktor-settings-toggle"[^>]*aria-expanded="false"><svg[^>]*aria-hidden="true"/,
  );
  assert.match(floating, /id="viktor-close"[^>]*><svg[^>]*aria-hidden="true"/);
  assert.match(
    floating,
    /\$\("viktor-settings-toggle"\)\.setAttribute\(\s*"aria-label",\s*t\("common\.settings"\),?\s*\)/,
  );
  assert.match(
    floating,
    /\$\("viktor-close"\)\.setAttribute\("aria-label",\s*t\("panel\.closePanel"\)\)/,
  );
});

test("opening settings does not force focus into the language selector", () => {
  assert.match(
    floating,
    /settings\.hidden = !settings\.hidden;[\s\S]*?setAttribute\(\s*"aria-expanded",\s*String\(!settings\.hidden\),?\s*\);/,
  );
  assert.doesNotMatch(floating, /viktor-language'\)\.focus\(\)/);
});

test("keep-awake setting is separated from language and has a focusable explanation tooltip", () => {
  assert.match(
    floating,
    /<section id="viktor-settings"[^>]*>[\s\S]*?<\/section>\s*<section id="viktor-power-settings"[^>]*>[\s\S]*?viktor-keep-awake-label[\s\S]*?viktor-keep-awake-help[\s\S]*?<\/section>/,
  );
  assert.match(
    floating,
    /<span id="viktor-keep-awake-help" aria-hidden="true">\?<\/span>/,
  );
  assert.match(
    floating,
    /id="viktor-keep-awake-description"[^>]*role="tooltip"/,
  );
  assert.match(
    css,
    /\.viktor-keep-awake-help:hover\s+#viktor-keep-awake-description/,
  );
  assert.doesNotMatch(
    css,
    /#viktor-keep-awake-help\s*\{[^}]*cursor:/s,
  );
  assert.doesNotMatch(floating, /<button id="viktor-keep-awake-help"/);
  assert.doesNotMatch(css, /viktor-keep-awake-help:focus|focus-within/);
  assert.doesNotMatch(
    css,
    /#viktor-keep-awake-help:hover\s*\{[^}]*color:/s,
  );
  assert.doesNotMatch(
    floating,
    /viktor-keep-awake-help[^`]*addEventListener\(["']click["']/s,
  );
});

test("panel header has an accessible localized ko-fi support action with extra spacing", () => {
  assert.match(floating, /id="viktor-support-link"/);
  assert.match(
    floating,
    /<div class="viktor-header-actions"><a id="viktor-support-link"[^>]*aria-label=""[^>]*><svg[^>]*aria-hidden="true" class="viktor-support-icon"/,
  );
  assert.match(floating, /ko-fi\.com\/mouraobuilds/);
  assert.match(floating, /viktor-support-icon/);
  assert.match(
    floating,
    /\$\("viktor-support-link"\)\.setAttribute\("aria-label",\s*t\("common\.support"\)\)/,
  );
  assert.match(
    floating,
    /\$\("viktor-support-link"\)\.title = t\("common\.support"\)/,
  );
  assert.doesNotMatch(floating, /<div id="viktor-support">/);
  assert.match(
    css,
    /#viktor-support-link\s*\{[^}]*margin-right:\s*var\(--viktor-space-4\)/s,
  );
});
