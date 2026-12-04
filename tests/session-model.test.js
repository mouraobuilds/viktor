const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const modelPath = path.join(__dirname, "..", "shared", "session-model.js");
const context = { crypto: { randomUUID: () => "generated-session" }, Date };
vm.runInNewContext(fs.readFileSync(modelPath, "utf8"), context);
const model = context.ViktorSessionModel;

test("creates indefinite and timer sessions with stable identities and absolute end times", () => {
  const indefinite = model.makeSession({
    tabId: 4,
    url: "https://example.com/",
    mode: "indefinite",
    now: 100,
    sessionId: "session-a",
  });
  const timer = model.makeSession({
    tabId: 5,
    url: "https://example.com/task",
    mode: "timer",
    durationMs: 60_000,
    now: 100,
    sessionId: "session-b",
  });
  assert.equal(indefinite.sessionId, "session-a");
  assert.equal(indefinite.endsAt, null);
  assert.equal(timer.endsAt, 60_100);
  assert.equal(
    model.findSessionIdByTab(
      { [indefinite.sessionId]: indefinite, [timer.sessionId]: timer },
      5,
    ),
    "session-b",
  );
  timer.tabId = null;
  assert.equal(timer.sessionId, "session-b");
});

test("enforces minimum, default, and maximum timer durations", () => {
  const makeTimer = (durationMs) =>
    model.makeSession({
      tabId: 1,
      url: "https://example.com",
      mode: "timer",
      durationMs,
      now: 100,
      sessionId: "timer",
    });
  assert.equal(makeTimer(1).endsAt, 60_100);
  assert.equal(makeTimer(undefined).endsAt, 25 * 60_000 + 100);
  assert.equal(makeTimer(13 * 60 * 60_000).endsAt, 12 * 60 * 60_000 + 100);
});

test("migrates legacy tab-keyed records idempotently and preserves existing session ids", () => {
  const legacy = {
    8: {
      tabId: 8,
      originalUrl: "https://example.com/legacy",
      mode: "indefinite",
      startedAt: 10,
    },
  };
  const once = model.normalizeSessions(legacy);
  assert.equal(once["8"].sessionId, "8");
  assert.equal(once["8"].tabId, 8);
  assert.deepEqual(model.normalizeSessions(once), once);
  const current = model.normalizeSessions({
    "session-current": {
      sessionId: "session-current",
      tabId: 9,
      mode: "indefinite",
    },
  });
  assert.equal(current["session-current"].tabId, 9);
});

test("normalization ensures no two active sessions retain the same tab association", () => {
  const normalized = model.normalizeSessions({
    first: {
      sessionId: "first",
      tabId: 12,
      status: "locked",
      mode: "indefinite",
    },
    second: {
      sessionId: "second",
      tabId: 12,
      status: "locked",
      mode: "indefinite",
    },
  });
  const tabIds = Object.values(normalized)
    .map((session) => session.tabId)
    .filter(Number.isInteger);
  assert.equal(new Set(tabIds).size, tabIds.length);
});

test("normalizes invalid records and keeps malformed pending unlock locked", () => {
  const normalized = model.normalizeSessions({
    broken: null,
    10: {
      sessionId: "session-pending",
      tabId: 10,
      status: "unlock_pending",
      unlockRequestedAt: NaN,
      mode: "timer",
      endsAt: "invalid",
      position: null,
    },
  });
  assert.equal(Object.keys(normalized).length, 1);
  assert.equal(normalized["session-pending"].status, "locked");
  assert.equal(normalized["session-pending"].endsAt, null);
  assert.equal(normalized["session-pending"].position.right, 20);
  assert.equal(normalized["session-pending"].position.bottom, 20);
});

test("derives unlock delay from timestamps and fails closed for invalid timestamps", () => {
  const pending = { unlockRequestedAt: 20_000 };
  assert.equal(model.unlockRemainingMs(pending, 25_000, 10_000), 5_000);
  assert.equal(model.unlockRemainingMs(pending, 30_000, 10_000), 0);
  assert.equal(
    model.unlockRemainingMs({ unlockRequestedAt: null }, 25_000, 10_000),
    Infinity,
  );
});
