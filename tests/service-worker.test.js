const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const root = path.join(__dirname, "..");

function createChromeMock({
  initialStorage = {},
  tabs = [{ id: 1, url: "https://example.com/work" }],
  keepAwakeEnabled = true,
} = {}) {
  const storage = {
    viktorSessions: structuredClone(initialStorage),
    viktorKeepAwake: keepAwakeEnabled,
  };
  let writeQueue = Promise.resolve();
  const alarms = new Map();
  const sentMessages = [];
  let nextTabId = 100;
  let tabCreationFails = false;
  const importedScripts = [];
  const event = () => {
    const listeners = [];
    return {
      listeners,
      addListener(listener) {
        listeners.push(listener);
      },
      async dispatch(...args) {
        const results = [];
        for (const listener of listeners) results.push(await listener(...args));
        return results;
      },
    };
  };
  const chrome = {
    storage: {
      onChanged: event(),
      local: {
        async get(key) {
          return { [key]: structuredClone(storage[key]) };
        },
        async set(values) {
          const snapshot = structuredClone(values);
          writeQueue = writeQueue.then(() => Object.assign(storage, snapshot));
          await writeQueue;
        },
      },
    },
    alarms: {
      onAlarm: event(),
      async create(name, info) {
        alarms.set(name, { name, ...info });
      },
      async clear(name) {
        return alarms.delete(name);
      },
    },
    action: {
      onClicked: event(),
      badgeText: "",
      title: "",
      async setBadgeText({ text }) {
        this.badgeText = text;
      },
      async setTitle({ title }) {
        this.title = title;
      },
      icons: new Map(),
      async setIcon({ tabId, path }) {
        this.icons.set(tabId, path);
      },
    },
    i18n: {
      getUILanguage() {
        return "pt-BR";
      },
    },
    power: {
      powerCalls: [],
      async requestKeepAwake(level) {
        this.powerCalls.push({ method: "requestKeepAwake", level });
      },
      async releaseKeepAwake() {
        this.powerCalls.push({ method: "releaseKeepAwake" });
      },
    },
    webNavigation: { onCommitted: event() },
    runtime: {
      onMessage: event(),
      onStartup: event(),
      onInstalled: event(),
      getURL(resource) {
        return `chrome-extension://test/${resource}`;
      },
    },
    tabs: {
      onRemoved: event(),
      onActivated: event(),
      async get(tabId) {
        const tab = tabs.find((item) => item.id === tabId);
        if (!tab) throw new Error("No tab");
        return tab;
      },
      async query(queryInfo = {}) {
        const matching = queryInfo.active
          ? tabs.filter((tab) => tab.active)
          : tabs;
        return matching.map((tab) => ({ ...tab }));
      },
      async sendMessage(tabId, message) {
        sentMessages.push({ tabId, message });
      },
      async create({ url, active = true }) {
        if (tabCreationFails) throw new Error("tab creation denied");
        const tab = { id: nextTabId++, url, active };
        tabs.push(tab);
        return tab;
      },
      async update(tabId, changes) {
        Object.assign(
          tabs.find((tab) => tab.id === tabId),
          changes,
        );
      },
    },
  };
  return {
    chrome,
    storage,
    alarms,
    sentMessages,
    powerCalls: () => chrome.power.powerCalls,
    tabs,
    importedScripts,
    failTabCreation(value) {
      tabCreationFails = value;
    },
  };
}

function loadServiceWorker(mock, { now = 1_000_000 } = {}) {
  let clock = now;
  class FakeDate extends Date {
    static now() {
      return clock;
    }
  }
  const context = {
    chrome: mock.chrome,
    fetch: async (url) => {
      const resourcePath = new URL(url).pathname
        .replace(/^\//, "")
        .replaceAll("/", path.sep);
      return {
        ok: true,
        status: 200,
        async json() {
          return JSON.parse(
            fs.readFileSync(path.join(root, resourcePath), "utf8"),
          );
        },
      };
    },
    Date: FakeDate,
    crypto: {
      randomUUID: (() => {
        let id = 0;
        return () => `test-session-${++id}`;
      })(),
    },
    console,
    setTimeout,
    clearTimeout,
  };
  context.globalThis = context;
  vm.createContext(context);
  context.importScripts = (...files) => {
    for (const file of files) {
      mock.importedScripts.push(file);
      const resource = new URL(file).pathname
        .replace(/^\//, "")
        .replaceAll("/", path.sep);
      const resolved = path.resolve(root, resource);
      vm.runInContext(fs.readFileSync(resolved, "utf8"), context, {
        filename: file,
      });
    }
  };
  for (const file of ["shared/session-model.js", "shared/ui-catalog.js"]) {
    const resolved = path.join(root, file);
    mock.importedScripts.push(file);
    vm.runInContext(fs.readFileSync(resolved, "utf8"), context, {
      filename: file,
    });
  }
  const workerSource = fs
    .readFileSync(path.join(root, "background", "service-worker.js"), "utf8")
    .replace(
      /^import ['"]\.\.\/shared\/(?:session-model|ui-catalog)\.js['"];\r?\n/gm,
      "",
    );
  vm.runInContext(workerSource, context, { filename: "service-worker.js" });
  return {
    setNow(value) {
      clock = value;
    },
    async message(message, tabId = 1) {
      let response;
      const [keepAlive] = await mock.chrome.runtime.onMessage.dispatch(
        message,
        { tab: { id: tabId } },
        (value) => {
          response = value;
        },
      );
      if (keepAlive !== true)
        throw new Error(
          "Async message listener did not keep the response channel open",
        );
      for (let attempt = 0; response === undefined && attempt < 20; attempt++)
        await new Promise((resolve) => setImmediate(resolve));
      return response;
    },
    async settled() {
      await new Promise((resolve) => setImmediate(resolve));
    },
  };
}

test("registers Chrome event listeners synchronously during worker evaluation", () => {
  const mock = createChromeMock();
  loadServiceWorker(mock);
  for (const [name, target] of [
    ["onMessage", mock.chrome.runtime.onMessage],
    ["onStartup", mock.chrome.runtime.onStartup],
    ["onInstalled", mock.chrome.runtime.onInstalled],
    ["onAlarm", mock.chrome.alarms.onAlarm],
    ["onRemoved", mock.chrome.tabs.onRemoved],
    ["onActivated", mock.chrome.tabs.onActivated],
    ["onCommitted", mock.chrome.webNavigation.onCommitted],
  ])
    assert.equal(
      target.listeners.length,
      1,
      `${name} listener should be registered synchronously`,
    );
});

test("declares an ES module service worker and imports shared scripts with relative module specifiers", () => {
  const mock = createChromeMock();
  loadServiceWorker(mock);
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
  );
  const worker = fs.readFileSync(
    path.join(root, "background", "service-worker.js"),
    "utf8",
  );
  assert.equal(manifest.background.type, "module");
  assert.match(worker, /^import ['"]\.\.\/shared\/session-model\.js['"];$/m);
  assert.match(worker, /^import ['"]\.\.\/shared\/ui-catalog\.js['"];$/m);
  assert.deepEqual(mock.importedScripts, [
    "shared/session-model.js",
    "shared/ui-catalog.js",
  ]);
});

test("starts independent sessions and stores them by sessionId", async () => {
  const mock = createChromeMock({
    tabs: [
      { id: 1, url: "https://example.com/work" },
      { id: 2, url: "https://example.com/study" },
    ],
  });
  const worker = loadServiceWorker(mock);
  await worker.settled();
  const first = await worker.message(
    { type: "VIKTOR_START", mode: "indefinite" },
    1,
  );
  const second = await worker.message(
    { type: "VIKTOR_START", mode: "timer", durationMs: 60_000 },
    2,
  );
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(Object.keys(mock.storage.viktorSessions).length, 2);
  assert.ok(mock.storage.viktorSessions[first.session.sessionId]);
  assert.ok(mock.storage.viktorSessions[second.session.sessionId]);
  assert.equal(
    mock.alarms.has(`viktor-session-${second.session.sessionId}`),
    true,
  );
});

test("updates toolbar icon for the active tab without affecting another tab session", async () => {
  const mock = createChromeMock({
    tabs: [
      { id: 1, url: "https://example.com/work" },
      { id: 2, url: "https://example.com/study", active: true },
    ],
  });
  const worker = loadServiceWorker(mock);
  await worker.settled();
  assert.equal(mock.chrome.action.icons.get(2)[16], "/assets/icon16-ready.png");

  await worker.message({ type: "VIKTOR_START", mode: "indefinite" }, 1);
  assert.equal(
    mock.chrome.action.icons.get(1)[16],
    "/assets/icon16-locked.png",
  );
  assert.equal(mock.chrome.action.icons.get(2)[16], "/assets/icon16-ready.png");

  await mock.chrome.tabs.onActivated.dispatch({ tabId: 1, windowId: 1 });
  assert.equal(
    mock.chrome.action.icons.get(1)[16],
    "/assets/icon16-locked.png",
  );
  await mock.chrome.tabs.onActivated.dispatch({ tabId: 2, windowId: 1 });
  assert.equal(mock.chrome.action.icons.get(2)[16], "/assets/icon16-ready.png");
});

test("restores the ready toolbar icon for a tab after its session is unlocked", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  const started = await worker.message({
    type: "VIKTOR_START",
    mode: "indefinite",
  });
  assert.equal(
    mock.chrome.action.icons.get(1)[16],
    "/assets/icon16-locked.png",
  );
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" });
  worker.setNow(60_000);
  await worker.message({ type: "VIKTOR_UNLOCK" });
  assert.equal(mock.chrome.action.icons.get(1)[16], "/assets/icon16-ready.png");
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId],
    undefined,
  );
});

test("preserves concurrent starts from separate tabs", async () => {
  const mock = createChromeMock({
    tabs: [
      { id: 1, url: "https://example.com/work" },
      { id: 2, url: "https://example.com/study" },
    ],
  });
  const worker = loadServiceWorker(mock);
  await worker.settled();
  const [first, second] = await Promise.all([
    worker.message({ type: "VIKTOR_START", mode: "indefinite" }, 1),
    worker.message({ type: "VIKTOR_START", mode: "indefinite" }, 2),
  ]);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(Object.keys(mock.storage.viktorSessions).length, 2);
});

test("rejects early unlock, persists pending state, cancels it, then permits after ten seconds", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  const started = await worker.message({
    type: "VIKTOR_START",
    mode: "indefinite",
  });
  const requested = await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" });
  assert.equal(requested.remainingMs, 10_000);
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId].status,
    "unlock_pending",
  );
  const early = await worker.message({ type: "VIKTOR_UNLOCK" });
  assert.equal(early.ok, false);
  await worker.message({ type: "VIKTOR_CANCEL_UNLOCK" });
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId].status,
    "locked",
  );
  assert.equal(
    mock.alarms.has(`viktor-unlock-${started.session.sessionId}`),
    false,
  );

  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" });
  worker.setNow(60_000);
  const confirmed = await worker.message({ type: "VIKTOR_UNLOCK" });
  assert.equal(confirmed.ok, true);
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId],
    undefined,
  );
  assert.ok(
    mock.sentMessages.some((item) => item.message.type === "VIKTOR_UNLOCKED"),
  );
});

test("notifies the content script after persisted unlock request and cancellation transitions", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" });
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" });
  assert.ok(
    mock.sentMessages.some(
      (item) =>
        item.message.type === "VIKTOR_STATE_CHANGED" && item.message.sessionId,
    ),
  );
  mock.sentMessages.length = 0;
  await worker.message({ type: "VIKTOR_CANCEL_UNLOCK" });
  assert.ok(
    mock.sentMessages.some(
      (item) => item.message.type === "VIKTOR_STATE_CHANGED",
    ),
  );
  mock.sentMessages.length = 0;
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" });
  worker.setNow(60_000);
  await mock.chrome.alarms.onAlarm.dispatch({
    name: "viktor-unlock-test-session-1",
  });
  assert.ok(
    mock.sentMessages.some(
      (item) => item.message.type === "VIKTOR_UNLOCK_READY",
    ),
  );
});

test("keeps navigation protection active while unlock is pending", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock);
  await worker.settled();
  const started = await worker.message({
    type: "VIKTOR_START",
    mode: "indefinite",
  });
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" });
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId].status,
    "unlock_pending",
  );

  await mock.chrome.webNavigation.onCommitted.dispatch({
    tabId: 1,
    frameId: 0,
    url: "https://example.com/another-page",
  });

  assert.equal(mock.tabs[0].url, started.session.originalUrl);
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId].lastKnownUrl,
    "https://example.com/another-page",
  );
  assert.ok(
    mock.sentMessages.some(
      (item) => item.message.type === "VIKTOR_EXIT_ATTEMPT",
    ),
  );
});

test("reconciles overdue timers from persisted timestamps after worker restart", async () => {
  const persisted = {
    sessionId: "expired-session",
    tabId: 1,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    mode: "timer",
    status: "locked",
    startedAt: 10,
    endsAt: 20,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: null,
    recoveryAttemptId: null,
  };
  const mock = createChromeMock({
    initialStorage: { "expired-session": persisted },
  });
  const worker = loadServiceWorker(mock, { now: 100 });
  await new Promise((resolve) => setTimeout(resolve, 10));
  await mock.chrome.runtime.onStartup.dispatch();
  const restored = await worker.message({ type: "VIKTOR_GET_SESSION" });
  assert.equal(restored.session, null);
  assert.deepEqual(mock.storage.viktorSessions, {});
  assert.ok(
    mock.sentMessages.some((item) => item.message.type === "VIKTOR_EXPIRED"),
  );
});

test("recovers an orphaned active session on startup and preserves its identity and timer", async () => {
  const persisted = {
    sessionId: "orphan-session",
    tabId: 1,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    mode: "timer",
    status: "locked",
    startedAt: 10,
    endsAt: 90_000,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: null,
    recoveryAttemptId: null,
  };
  const mock = createChromeMock({
    initialStorage: { "orphan-session": persisted },
    tabs: [],
  });
  const worker = loadServiceWorker(mock, { now: 1_000 });
  await worker.settled();
  await mock.chrome.runtime.onStartup.dispatch();
  await mock.chrome.runtime.onStartup.dispatch();

  const restored = await worker.message({ type: "VIKTOR_GET_SESSION" }, 100);
  const session = mock.storage.viktorSessions["orphan-session"];
  assert.equal(restored.session.sessionId, "orphan-session");
  assert.equal(session.tabId, 100);
  assert.equal(session.endsAt, 90_000);
  assert.equal(mock.tabs.length, 1);
  assert.equal(mock.tabs[0].url, "https://example.com/work");
  assert.ok(mock.alarms.has("viktor-session-orphan-session"));
});

test("reconciles a recovery tab created before a worker restart without opening a duplicate", async () => {
  const pending = {
    sessionId: "pending-recovery",
    tabId: null,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    recoveryUrl: "https://example.com/work",
    recoveryAttemptId: "attempt-1",
    mode: "indefinite",
    status: "recovery_pending",
    startedAt: 10,
    endsAt: null,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: null,
  };
  const mock = createChromeMock({
    initialStorage: { "pending-recovery": pending },
    tabs: [{ id: 101, url: "https://example.com/work" }],
  });
  const worker = loadServiceWorker(mock, { now: 1_000 });
  await worker.settled();
  await mock.chrome.runtime.onStartup.dispatch();

  assert.equal(mock.tabs.length, 1);
  assert.equal(mock.storage.viktorSessions["pending-recovery"].tabId, 101);
  await mock.chrome.runtime.onStartup.dispatch();
  assert.equal(mock.tabs.length, 1);
  assert.equal(mock.storage.viktorSessions["pending-recovery"].tabId, 101);
});

test("startup reconciliation does not duplicate a replacement already created for a pending recovery", async () => {
  const pending = {
    sessionId: "pending-recovery",
    tabId: null,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    recoveryUrl: "https://example.com/work",
    recoveryAttemptId: "attempt-1",
    mode: "indefinite",
    status: "recovery_pending",
    startedAt: 10,
    endsAt: null,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: null,
  };
  const mock = createChromeMock({
    initialStorage: { "pending-recovery": pending },
    tabs: [{ id: 101, url: "https://example.com/work" }],
  });
  const worker = loadServiceWorker(mock, { now: 1_000 });
  await worker.settled();
  await mock.chrome.runtime.onStartup.dispatch();

  assert.equal(mock.tabs.length, 1);
  assert.equal(mock.storage.viktorSessions["pending-recovery"].tabId, 101);
  await mock.chrome.runtime.onStartup.dispatch();
  assert.equal(mock.tabs.length, 1);
  assert.equal(mock.storage.viktorSessions["pending-recovery"].tabId, 101);
});

test("persists recovery failure and exposes it through the toolbar badge", async () => {
  const persisted = {
    sessionId: "failed-recovery",
    tabId: 1,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    mode: "indefinite",
    status: "locked",
    startedAt: 10,
    endsAt: null,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: null,
    recoveryAttemptId: null,
  };
  const mock = createChromeMock({
    initialStorage: { "failed-recovery": persisted },
    tabs: [],
  });
  mock.failTabCreation(true);
  const worker = loadServiceWorker(mock, { now: 1_000 });
  await worker.settled();
  await mock.chrome.runtime.onStartup.dispatch();

  assert.equal(
    mock.storage.viktorSessions["failed-recovery"].status,
    "recovery_failed",
  );
  assert.equal(mock.chrome.action.badgeText, "ERR");
  assert.match(mock.chrome.action.title, /falha/i);
});

test("adopts an existing matching tab for a locked session orphaned at browser startup", async () => {
  const persisted = {
    sessionId: "orphan-with-open-tab",
    tabId: 1,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    mode: "indefinite",
    status: "locked",
    startedAt: 10,
    endsAt: null,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: null,
    recoveryAttemptId: null,
  };
  const mock = createChromeMock({
    initialStorage: { "orphan-with-open-tab": persisted },
    tabs: [{ id: 101, url: "https://example.com/work" }],
  });
  const worker = loadServiceWorker(mock, { now: 1_000 });
  await worker.settled();
  await mock.chrome.runtime.onStartup.dispatch();

  assert.equal(mock.tabs.length, 1);
  assert.equal(mock.storage.viktorSessions["orphan-with-open-tab"].tabId, 101);
});

test("uses persisted unlock timestamp again after worker restart", async () => {
  const pending = {
    sessionId: "pending-session",
    tabId: 1,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    mode: "indefinite",
    status: "unlock_pending",
    startedAt: 1_000,
    endsAt: null,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: 50_000,
    recoveryAttemptId: null,
  };
  const mock = createChromeMock({
    initialStorage: { "pending-session": pending },
  });
  const worker = loadServiceWorker(mock, { now: 55_000 });
  await new Promise((resolve) => setTimeout(resolve, 10));
  await mock.chrome.runtime.onStartup.dispatch();
  const result = await worker.message({ type: "VIKTOR_GET_SESSION" });
  assert.equal(result.session.status, "unlock_pending");
  assert.equal(result.unlockRemainingMs, 5_000);
  assert.equal(mock.alarms.has("viktor-unlock-pending-session"), true);
});

test("ignores stale alarms after the corresponding session has ended", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock, { now: 10_000 });
  await worker.settled();
  const started = await worker.message({
    type: "VIKTOR_START",
    mode: "timer",
    durationMs: 60_000,
  });
  worker.setNow(started.session.endsAt);
  await mock.chrome.alarms.onAlarm.dispatch({
    name: `viktor-session-${started.session.sessionId}`,
  });
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId],
    undefined,
  );
  await mock.chrome.alarms.onAlarm.dispatch({
    name: `viktor-session-${started.session.sessionId}`,
  });
  assert.equal(
    mock.storage.viktorSessions[started.session.sessionId],
    undefined,
  );
});

test("persists only finite, non-negative mascot position updates", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock);
  await worker.settled();
  const started = await worker.message({
    type: "VIKTOR_START",
    mode: "indefinite",
  });
  await worker.message({
    type: "VIKTOR_UPDATE_POSITION",
    position: { right: 42, bottom: 31 },
  });
  assert.deepEqual(
    mock.storage.viktorSessions[started.session.sessionId].position,
    { right: 42, bottom: 31 },
  );
  const restored = await worker.message({ type: "VIKTOR_GET_SESSION" });
  assert.deepEqual(restored.session.position, { right: 42, bottom: 31 });
  await worker.message({
    type: "VIKTOR_UPDATE_POSITION",
    position: { right: Infinity, bottom: -10 },
  });
  assert.deepEqual(
    mock.storage.viktorSessions[started.session.sessionId].position,
    { right: 42, bottom: 31 },
  );
  await worker.message({
    type: "VIKTOR_UPDATE_POSITION",
    position: { right: -4, bottom: 12 },
  });
  assert.deepEqual(
    mock.storage.viktorSessions[started.session.sessionId].position,
    { right: 0, bottom: 12 },
  );
});

test("requests keep-awake when starting a session", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" });
  const calls = mock.powerCalls();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "requestKeepAwake");
  assert.equal(calls[0].level, "system");
});

test("releases keep-awake when unlocking a session", async () => {
  const mock = createChromeMock();
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" });
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" });
  worker.setNow(60_000);
  await worker.message({ type: "VIKTOR_UNLOCK" });
  const calls = mock.powerCalls();
  const releases = calls.filter((c) => c.method === "releaseKeepAwake");
  assert.equal(releases.length, 1);
});

test("does not release keep-awake while another session is active", async () => {
  const mock = createChromeMock({
    tabs: [
      { id: 1, url: "https://example.com/work" },
      { id: 2, url: "https://example.com/study" },
    ],
  });
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" }, 1);
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" }, 2);
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" }, 1);
  worker.setNow(60_000);
  await worker.message({ type: "VIKTOR_UNLOCK" }, 1);
  const calls = mock.powerCalls();
  assert.equal(
    calls.filter((call) => call.method === "requestKeepAwake").length,
    1,
  );
  const releases = calls.filter((c) => c.method === "releaseKeepAwake");
  assert.equal(releases.length, 0);
});

test("releases keep-awake after the final active session ends", async () => {
  const mock = createChromeMock({
    tabs: [
      { id: 1, url: "https://example.com/work" },
      { id: 2, url: "https://example.com/study" },
    ],
  });
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" }, 1);
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" }, 2);
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" }, 1);
  worker.setNow(60_000);
  await worker.message({ type: "VIKTOR_UNLOCK" }, 1);
  await worker.message({ type: "VIKTOR_REQUEST_UNLOCK" }, 2);
  worker.setNow(70_000);
  await worker.message({ type: "VIKTOR_UNLOCK" }, 2);
  assert.equal(
    mock
      .powerCalls()
      .filter((call) => call.method === "releaseKeepAwake").length,
    1,
  );
});

test("does not request keep-awake when preference is disabled", async () => {
  const mock = createChromeMock({ keepAwakeEnabled: false });
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" });
  const calls = mock.powerCalls();
  assert.equal(calls.length, 0);
});

test("updates keep-awake when preference changes during an active session", async () => {
  const mock = createChromeMock({ keepAwakeEnabled: false });
  const worker = loadServiceWorker(mock, { now: 50_000 });
  await worker.settled();
  await worker.message({ type: "VIKTOR_START", mode: "indefinite" });
  assert.equal(mock.powerCalls().length, 0);

  mock.storage.viktorKeepAwake = true;
  await mock.chrome.storage.onChanged.dispatch(
    { viktorKeepAwake: { newValue: true } },
    "local",
  );
  await worker.settled();
  assert.deepEqual(mock.powerCalls(), [
    { method: "requestKeepAwake", level: "system" },
  ]);

  mock.storage.viktorKeepAwake = false;
  await mock.chrome.storage.onChanged.dispatch(
    { viktorKeepAwake: { oldValue: true, newValue: false } },
    "local",
  );
  await worker.settled();
  assert.deepEqual(mock.powerCalls(), [
    { method: "requestKeepAwake", level: "system" },
    { method: "releaseKeepAwake" },
  ]);
});

test("reconciliation re-requests keep-awake for active session after restart", async () => {
  const persisted = {
    sessionId: "active-session",
    tabId: 1,
    originalUrl: "https://example.com/work",
    lastKnownUrl: "https://example.com/work",
    mode: "indefinite",
    status: "locked",
    startedAt: 10,
    endsAt: null,
    recoveryEnabled: true,
    position: { right: 20, bottom: 20 },
    unlockRequestedAt: null,
    recoveryAttemptId: null,
  };
  const mock = createChromeMock({
    initialStorage: { "active-session": persisted },
    tabs: [],
  });
  const worker = loadServiceWorker(mock, { now: 1_000 });
  await worker.settled();
  await mock.chrome.runtime.onStartup.dispatch();
  const calls = mock.powerCalls();
  const requests = calls.filter((c) => c.method === "requestKeepAwake");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].level, "system");
});
