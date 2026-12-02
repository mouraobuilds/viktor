const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const floating = fs.readFileSync(path.join(root, 'content', 'floating.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'content', 'floating.css'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

test('floating mascot uses the approved ready and locked SVG assets', () => {
  assert.match(floating, /assets\/icon-\$\{session \? 'locked' : 'ready'\}\.svg/);
  for (const state of ['ready', 'locked']) {
    const resource = `assets/icon-${state}.svg`;
    assert.ok(fs.existsSync(path.join(root, resource)), `${resource} exists`);
    assert.ok(manifest.web_accessible_resources.some(entry => entry.resources.includes(resource)));
  }
  assert.match(floating, /mascot\.alt = ''/);
  assert.match(floating, /mascot\.draggable = false/);
  assert.match(floating, /mascot\.setAttribute\('aria-hidden', 'true'\)/);
});

test('floating interface follows the documented typography, palette, and square-corner system', () => {
  assert.match(css, /--viktor-font:\s*"Roboto Mono",\s*monospace/);
  assert.match(css, /--viktor-color-background:\s*#0a0a0a/i);
  assert.match(css, /--viktor-color-secondary:\s*#141414/i);
  assert.match(css, /--viktor-color-elevated:\s*#1c1c1c/i);
  assert.match(css, /--viktor-color-locked:\s*#e53935/i);
  for (const [, radius] of css.matchAll(/border-radius\s*:\s*([^;]+);/gi)) {
    assert.equal(radius.trim(), '0', 'all interface corners remain square');
  }
  for (const [, family] of css.matchAll(/font-family\s*:\s*([^;]+);/gi)) {
    assert.equal(family.trim(), 'var(--viktor-font)', 'all interface text uses the brand font');
  }
});

test('floating mascot has a white ready border and Viktor red locked border', () => {
  assert.match(css, /#viktor-head\s*\{[^}]*border:\s*1px solid var\(--viktor-color-white\)/s);
  assert.match(css, /#viktor-head\.is-locked\s*\{\s*border-color:\s*var\(--viktor-color-locked\)/);
});

test('panel header uses angular decorative SVGs and retains accessible button names', () => {
  assert.doesNotMatch(floating, /[⚙×]/);
  assert.match(floating, /id="viktor-settings-toggle"[^>]*aria-expanded="false"><svg[^>]*aria-hidden="true"/);
  assert.match(floating, /id="viktor-close"[^>]*><svg[^>]*aria-hidden="true"/);
  assert.match(floating, /\$\('viktor-settings-toggle'\)\.setAttribute\('aria-label', t\('common\.settings'\)\)/);
  assert.match(floating, /\$\('viktor-close'\)\.setAttribute\('aria-label', t\('panel\.closePanel'\)\)/);
});

test('opening settings does not force focus into the language selector', () => {
  assert.match(floating, /settings\.hidden = !settings\.hidden;[\s\S]*?setAttribute\('aria-expanded', String\(!settings\.hidden\)\);/);
  assert.doesNotMatch(floating, /viktor-language'\)\.focus\(\)/);
});

test('floating panel has a localized ko-fi support link', () => {
  assert.match(floating, /id="viktor-support-link"/);
  assert.match(floating, /ko-fi\.com\/mouraobuilds/);
  assert.match(floating, /id="viktor-support-text"/);
  assert.match(floating, /viktor-support-icon/);
});