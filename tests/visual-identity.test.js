const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const floating = fs.readFileSync(path.join(root, 'content', 'floating.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

test('floating mascot uses the approved ready and locked SVG assets', () => {
  assert.match(floating, /assets\/icon-\$\{session \? 'locked' : 'ready'\}\.svg/);
  for (const state of ['ready', 'locked']) {
    const resource = `assets/icon-${state}.svg`;
    assert.ok(fs.existsSync(path.join(root, resource)), `${resource} exists`);
    assert.ok(manifest.web_accessible_resources.some(entry => entry.resources.includes(resource)));
  }
  assert.match(floating, /mascot\.alt = ''/);
  assert.match(floating, /mascot\.setAttribute\('aria-hidden', 'true'\)/);
});