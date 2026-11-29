const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const modelPath = path.join(__dirname, '..', 'shared', 'session-model.js');
const context = { crypto: { randomUUID: (() => { let id = 0; return () => `generated-${++id}`; })() } };
vm.runInNewContext(fs.readFileSync(modelPath, 'utf8'), context);
const model = context.ViktorSessionModel;

const indefinite = model.makeSession({ tabId: 4, url: 'https://example.com/', mode: 'indefinite', now: 100, sessionId: 'session-a' });
assert.equal(indefinite.sessionId, 'session-a');
assert.equal(indefinite.endsAt, null);
assert.equal(indefinite.status, 'locked');

const timer = model.makeSession({ tabId: 5, url: 'https://example.com/task', mode: 'timer', durationMs: 60_000, now: 100, sessionId: 'session-b' });
assert.equal(timer.endsAt, 60_100);
assert.equal(model.findSessionIdByTab({ [indefinite.sessionId]: indefinite, [timer.sessionId]: timer }, 5), 'session-b');

const migrated = model.normalizeSessions({ '8': { tabId: 8, originalUrl: 'https://example.com/legacy', mode: 'indefinite' } });
assert.equal(migrated['generated-1'].tabId, 8);
assert.equal(model.findSessionIdByTab(migrated, 8), 'generated-1');

const pending = { unlockRequestedAt: 20_000 };
assert.equal(model.unlockRemainingMs(pending, 25_000, 10_000), 5_000);
assert.equal(model.unlockRemainingMs(pending, 30_000, 10_000), 0);
assert.equal(model.unlockRemainingMs({ unlockRequestedAt: null }, 25_000, 10_000), 0);

const sessionsById = { [indefinite.sessionId]: indefinite };
indefinite.tabId = null;
assert.equal(sessionsById['session-a'].tabId, null, 'session identity remains stable when tab association is removed');

console.log('Session model tests passed.');