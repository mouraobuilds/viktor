import "../shared/session-model.js";
import "../shared/ui-catalog.js";
let uiCatalogPromise;
const getUiCatalog = () => {
  uiCatalogPromise ||= ViktorUiCatalog.loadUiCatalog().catch((error) => {
    uiCatalogPromise = null;
    throw error;
  });
  return uiCatalogPromise;
};
const t = async (key, substitutions) =>
  ViktorUiCatalog.getMessage(await getUiCatalog(), key, substitutions);

const {
  STORAGE_KEY,
  normalizeSessions,
  findSessionIdByTab,
  makeSession,
  unlockRemainingMs,
} = ViktorSessionModel;
const ALARM_PREFIX = "viktor-session-";
const UNLOCK_ALARM_PREFIX = "viktor-unlock-";
const UNLOCK_DELAY_MS = 10_000;
const KEEP_AWAKE_STORAGE_KEY = "viktorKeepAwake";
let keepAwakeRequested = false;
let sessionOperationQueue = Promise.resolve();

function runSessionOperation(operation) {
  sessionOperationQueue = sessionOperationQueue.then(operation, operation);
  return sessionOperationQueue;
}

async function readSessions() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const sessions = normalizeSessions(data[STORAGE_KEY]);
  const migrated = Object.entries(data[STORAGE_KEY] || {}).some(
    ([key, value]) =>
      !value ||
      typeof value !== "object" ||
      !value.sessionId ||
      key !== value.sessionId ||
      (value.status === "unlock_pending" &&
        !Number.isFinite(value.unlockRequestedAt)),
  );
  if (migrated) await writeSessions(sessions);
  return sessions;
}

async function writeSessions(sessions) {
  await chrome.storage.local.set({ [STORAGE_KEY]: sessions });
}

function isSupportedUrl(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

async function shouldKeepAwake() {
  const data = await chrome.storage.local.get(KEEP_AWAKE_STORAGE_KEY);
  return data[KEEP_AWAKE_STORAGE_KEY] !== false;
}

async function syncKeepAwake(sessions) {
  const enabled = await shouldKeepAwake();
  const now = Date.now();
  const hasActiveSession = Object.values(sessions).some(
    (session) =>
      ["locked", "unlock_pending"].includes(session.status) &&
      (!session.endsAt || session.endsAt > now),
  );
  const shouldRequest = enabled && hasActiveSession;
  if (shouldRequest === keepAwakeRequested) return;

  try {
    if (shouldRequest) chrome.power.requestKeepAwake("system");
    else chrome.power.releaseKeepAwake();
    keepAwakeRequested = shouldRequest;
  } catch {
    // Power API may be unavailable; keep the session transition independent.
  }
}

function sessionForTab(sessions, tabId) {
  const sessionId = findSessionIdByTab(sessions, tabId);
  return sessionId ? sessions[sessionId] : null;
}

function isSessionProtectingNavigation(session) {
  return Boolean(
    session &&
    [
      "locked",
      "unlock_pending",
      "recovery_pending",
      "recovery_failed",
    ].includes(session.status),
  );
}

async function updateActionIcon(tabId) {
  if (!Number.isInteger(tabId)) {
    const [activeTab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    tabId = activeTab?.id;
  }
  if (!Number.isInteger(tabId)) return;
  const sessions = await readSessions();
  const session = sessionForTab(sessions, tabId);
  const isLocked =
    session &&
    [
      "locked",
      "unlock_pending",
      "recovery_pending",
      "recovery_failed",
    ].includes(session.status);
  const state = isLocked ? "locked" : "ready";
  await chrome.action.setIcon({
    tabId,
    path: {
      16: `/assets/icon16-${state}.png`,
      32: `/assets/icon32-${state}.png`,
      48: `/assets/icon48-${state}.png`,
      128: `/assets/icon128-${state}.png`,
    },
  });
}

async function sendToTab(tabId, message) {
  if (!Number.isInteger(tabId)) return;
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    // The tab may have closed or lost its content script context.
  }
}

async function notifySessionChanged(session) {
  if (!session || !Number.isInteger(session.tabId)) return;
  await sendToTab(session.tabId, {
    type: "VIKTOR_STATE_CHANGED",
    sessionId: session.sessionId,
  });
}

async function finalizeSession(
  sessions,
  session,
  messageType = "VIKTOR_EXPIRED",
) {
  delete sessions[session.sessionId];
  await writeSessions(sessions);
  await syncKeepAwake(sessions);
  await chrome.alarms.clear(ALARM_PREFIX + session.sessionId);
  await chrome.alarms.clear(UNLOCK_ALARM_PREFIX + session.sessionId);
  await sendToTab(session.tabId, {
    type: messageType,
    sessionId: session.sessionId,
  });
  await updateActionIcon(session.tabId);
}

chrome.tabs.onActivated.addListener(({ tabId }) => {
  void updateActionIcon(tabId);
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local" || !changes[KEEP_AWAKE_STORAGE_KEY]) return;
  void runSessionOperation(async () => {
    const sessions = await readSessions();
    await syncKeepAwake(sessions);
  });
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!Number.isInteger(tab.id) || !isSupportedUrl(tab.url)) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "VIKTOR_TOGGLE" });
  } catch {
    // The tab may have navigated or may not accept extension messages.
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  runSessionOperation(async () => {
    const tabId = sender.tab?.id;
    if (message.type === "VIKTOR_GET_SESSION" && tabId != null) {
      const sessions = await readSessions();
      const session = sessionForTab(sessions, tabId);
      if (session?.endsAt && session.endsAt <= Date.now()) {
        await finalizeSession(sessions, session);
        sendResponse({ session: null });
      } else {
        sendResponse({
          session: session || null,
          unlockRemainingMs: session
            ? unlockRemainingMs(session, Date.now(), UNLOCK_DELAY_MS)
            : 0,
        });
      }
      return;
    }

    if (message.type === "VIKTOR_START" && tabId != null) {
      const tab = await chrome.tabs.get(tabId);
      if (!isSupportedUrl(tab.url))
        return sendResponse({
          ok: false,
          error: await t("errors.unsupportedPage"),
        });
      const sessions = await readSessions();
      const existing = sessionForTab(sessions, tabId);
      if (existing)
        return sendResponse({
          ok: false,
          error: await t("errors.alreadyActive"),
        });
      const session = makeSession({
        tabId,
        url: tab.url,
        mode: message.mode,
        durationMs: message.durationMs,
        position: message.position,
      });
      sessions[session.sessionId] = session;
      await writeSessions(sessions);
      await syncKeepAwake(sessions);
      if (session.endsAt) {
        try {
          await chrome.alarms.create(ALARM_PREFIX + session.sessionId, {
            when: session.endsAt,
          });
        } catch (error) {
          delete sessions[session.sessionId];
          await writeSessions(sessions);
          throw error;
        }
      }
      await updateActionIcon(tabId);
      sendResponse({ ok: true, session });
      return;
    }

    if (message.type === "VIKTOR_REQUEST_UNLOCK" && tabId != null) {
      const sessions = await readSessions();
      const session = sessionForTab(sessions, tabId);
      if (!session)
        return sendResponse({
          ok: false,
          error: await t("errors.noActiveSession"),
        });
      if (session.endsAt && session.endsAt <= Date.now()) {
        await finalizeSession(sessions, session);
        return sendResponse({
          ok: false,
          error: await t("errors.expiredSession"),
        });
      }
      if (session.status !== "unlock_pending") {
        session.status = "unlock_pending";
        session.unlockRequestedAt = Date.now();
        await writeSessions(sessions);
        await notifySessionChanged(session);
      }
      const remainingMs = unlockRemainingMs(
        session,
        Date.now(),
        UNLOCK_DELAY_MS,
      );
      if (remainingMs)
        await chrome.alarms.create(UNLOCK_ALARM_PREFIX + session.sessionId, {
          when: session.unlockRequestedAt + UNLOCK_DELAY_MS,
        });
      sendResponse({ ok: true, remainingMs });
      return;
    }

    if (message.type === "VIKTOR_CANCEL_UNLOCK" && tabId != null) {
      const sessions = await readSessions();
      const session = sessionForTab(sessions, tabId);
      if (session?.status === "unlock_pending") {
        session.status = "locked";
        session.unlockRequestedAt = null;
        await writeSessions(sessions);
        await chrome.alarms.clear(UNLOCK_ALARM_PREFIX + session.sessionId);
        await notifySessionChanged(session);
      }
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "VIKTOR_UNLOCK" && tabId != null) {
      const sessions = await readSessions();
      const session = sessionForTab(sessions, tabId);
      if (!session) return sendResponse({ ok: true });
      if (session.endsAt && session.endsAt <= Date.now()) {
        await finalizeSession(sessions, session);
        return sendResponse({
          ok: false,
          error: await t("errors.expiredSession"),
        });
      }
      if (
        session.status !== "unlock_pending" ||
        unlockRemainingMs(session, Date.now(), UNLOCK_DELAY_MS) > 0
      ) {
        return sendResponse({
          ok: false,
          error: await t("errors.unlockDelay"),
        });
      }
      await finalizeSession(sessions, session, "VIKTOR_UNLOCKED");
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "VIKTOR_UPDATE_POSITION" && tabId != null) {
      const sessions = await readSessions();
      const session = sessionForTab(sessions, tabId);
      const position = message.position;
      if (
        session &&
        Number.isFinite(position?.right) &&
        Number.isFinite(position?.bottom)
      ) {
        session.position = {
          right: Math.max(0, position.right),
          bottom: Math.max(0, position.bottom),
        };
        await writeSessions(sessions);
      }
      sendResponse({ ok: true });
      return;
    }
    sendResponse({ ok: false, error: await t("errors.unknownMessage") });
  }).catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  await runSessionOperation(async () => {
    const sessions = await readSessions();
    const isUnlock = alarm.name.startsWith(UNLOCK_ALARM_PREFIX);
    const isTimer = alarm.name.startsWith(ALARM_PREFIX) && !isUnlock;
    if (!isUnlock && !isTimer) return;
    const sessionId = alarm.name.slice(
      (isUnlock ? UNLOCK_ALARM_PREFIX : ALARM_PREFIX).length,
    );
    const session = sessions[sessionId];
    if (!session) return;
    if (isTimer && session.endsAt && session.endsAt <= Date.now())
      await finalizeSession(sessions, session);
    if (
      isUnlock &&
      session.status === "unlock_pending" &&
      unlockRemainingMs(session, Date.now(), UNLOCK_DELAY_MS) === 0
    ) {
      await sendToTab(session.tabId, {
        type: "VIKTOR_STATE_CHANGED",
        sessionId,
      });
      await sendToTab(session.tabId, {
        type: "VIKTOR_UNLOCK_READY",
        sessionId,
      });
    }
  });
});

async function reconcileSessions() {
  await runSessionOperation(async () => {
    const sessions = await readSessions();
    const tabs = await chrome.tabs.query({});
    const openTabIds = new Set(tabs.map((tab) => tab.id));
    const claimedTabIds = new Set(
      Object.values(sessions)
        .map((session) => session.tabId)
        .filter(Number.isInteger),
    );
    let recoveryFailed = false;
    for (const session of Object.values(sessions)) {
      if (session.endsAt && session.endsAt <= Date.now()) {
        await finalizeSession(sessions, session);
        continue;
      }
      if (session.tabId != null && !openTabIds.has(session.tabId)) {
        session.tabId = null;
      }
      if (
        session.status === "recovery_pending" &&
        session.recoveryAttemptId &&
        session.recoveryUrl
      ) {
        const existingReplacement = tabs.find(
          (tab) =>
            !claimedTabIds.has(tab.id) && tab.url === session.recoveryUrl,
        );
        try {
          const replacement =
            existingReplacement ||
            (await chrome.tabs.create({
              url: session.recoveryUrl,
              active: true,
            }));
          session.tabId = replacement.id;
          claimedTabIds.add(replacement.id);
          session.status = "locked";
          session.recoveryAttemptId = null;
          session.recoveryUrl = null;
        } catch {
          session.status = "recovery_failed";
          recoveryFailed = true;
        }
      } else if (
        (session.status === "locked" || session.status === "unlock_pending") &&
        session.tabId == null &&
        session.recoveryEnabled
      ) {
        try {
          const recoveryUrl = session.lastKnownUrl || session.originalUrl;
          const existingTab = tabs.find(
            (tab) => !claimedTabIds.has(tab.id) && tab.url === recoveryUrl,
          );
          const replacement =
            existingTab ||
            (await chrome.tabs.create({ url: recoveryUrl, active: true }));
          session.tabId = replacement.id;
          session.status = "locked";
          claimedTabIds.add(replacement.id);
        } catch {
          session.status = "recovery_failed";
          recoveryFailed = true;
        }
      }
      if (session.endsAt)
        await chrome.alarms.create(ALARM_PREFIX + session.sessionId, {
          when: session.endsAt,
        });
      if (
        session.status === "unlock_pending" &&
        session.unlockRequestedAt != null
      ) {
        const remaining = unlockRemainingMs(
          session,
          Date.now(),
          UNLOCK_DELAY_MS,
        );
        if (remaining)
          await chrome.alarms.create(UNLOCK_ALARM_PREFIX + session.sessionId, {
            when: session.unlockRequestedAt + UNLOCK_DELAY_MS,
          });
        else {
          await sendToTab(session.tabId, {
            type: "VIKTOR_STATE_CHANGED",
            sessionId: session.sessionId,
          });
          await sendToTab(session.tabId, {
            type: "VIKTOR_UNLOCK_READY",
            sessionId: session.sessionId,
          });
        }
      }
    }
    await syncKeepAwake(sessions);
    await writeSessions(sessions);
    const hasRecoveryFailure =
      recoveryFailed ||
      Object.values(sessions).some(
        (session) => session.status === "recovery_failed",
      );
    const badgeText = hasRecoveryFailure
      ? await t("background.recoveryBadge").catch(() => "ERR")
      : "";
    await chrome.action.setBadgeText({ text: badgeText });
    await updateActionIcon();
    try {
      const catalog = await getUiCatalog();
      await chrome.action.setTitle({
        title: hasRecoveryFailure
          ? ViktorUiCatalog.getMessage(catalog, "errors.recoveryFailed")
          : ViktorUiCatalog.getMessage(catalog, "background.actionTitle"),
      });
    } catch (error) {
      console.error("Viktor action title localization unavailable", error);
    }
  });
}

chrome.runtime.onStartup.addListener(() => {
  void reconcileSessions();
});
chrome.runtime.onInstalled.addListener(() => {
  void reconcileSessions();
});
void reconcileSessions();

chrome.webNavigation.onCommitted.addListener(async (details) => {
  await runSessionOperation(async () => {
    if (details.frameId !== 0) return;
    const sessions = await readSessions();
    const session = sessionForTab(sessions, details.tabId);
    if (
      !isSessionProtectingNavigation(session) ||
      details.url === session.originalUrl
    )
      return;
    session.lastKnownUrl = details.url;
    await writeSessions(sessions);
    try {
      await chrome.tabs.update(details.tabId, { url: session.originalUrl });
      await sendToTab(details.tabId, { type: "VIKTOR_EXIT_ATTEMPT" });
    } catch {
      // The tab may have closed before its protected URL could be restored.
    }
  });
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await runSessionOperation(async () => {
    const sessions = await readSessions();
    const sessionId = findSessionIdByTab(sessions, tabId);
    const session = sessionId ? sessions[sessionId] : null;
    if (
      !session ||
      !session.recoveryEnabled ||
      !isSupportedUrl(session.lastKnownUrl || session.originalUrl)
    )
      return;
    if (session.status === "recovery_pending" && session.recoveryAttemptId)
      return;
    if (session.endsAt && session.endsAt <= Date.now()) {
      await finalizeSession(sessions, session);
      return;
    }
    session.tabId = null;
    session.status = "recovery_pending";
    session.recoveryAttemptId = crypto.randomUUID();
    session.recoveryUrl = session.lastKnownUrl || session.originalUrl;
    await writeSessions(sessions);
    try {
      const replacement = await chrome.tabs.create({
        url: session.recoveryUrl,
        active: true,
      });
      session.tabId = replacement.id;
      session.status = "locked";
      session.recoveryAttemptId = null;
      session.recoveryUrl = null;
      await writeSessions(sessions);
    } catch {
      session.status = "recovery_failed";
      await writeSessions(sessions);
    }
  });
});
