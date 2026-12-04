(() => {
  const STORAGE_KEY = "viktorSessions";

  function normalizeSessions(stored) {
    if (!stored || typeof stored !== "object" || Array.isArray(stored))
      return {};
    const sessions = {};
    const usedTabIds = new Set();
    for (const [key, value] of Object.entries(stored)) {
      if (!value || typeof value !== "object") continue;
      const sessionId =
        typeof value.sessionId === "string" && value.sessionId
          ? value.sessionId
          : key;
      if (!sessionId) continue;
      const mode = value.mode === "timer" ? "timer" : "indefinite";
      const startedAt = Number.isFinite(value.startedAt)
        ? value.startedAt
        : Date.now();
      const candidateTabId = Number.isInteger(value.tabId)
        ? value.tabId
        : Number.isInteger(Number(key))
          ? Number(key)
          : null;
      const tabId =
        candidateTabId != null && usedTabIds.has(candidateTabId)
          ? null
          : candidateTabId;
      if (tabId != null) usedTabIds.add(tabId);
      const migrated = {
        status: "locked",
        unlockRequestedAt: null,
        recoveryAttemptId: null,
        ...value,
        sessionId,
        mode,
        startedAt,
        endsAt:
          mode === "timer" && Number.isFinite(value.endsAt)
            ? value.endsAt
            : null,
        tabId,
        recoveryEnabled: value.recoveryEnabled !== false,
        position:
          value.position &&
          Number.isFinite(value.position.right) &&
          Number.isFinite(value.position.bottom)
            ? value.position
            : { right: 20, bottom: 20 },
      };
      if (
        ![
          "locked",
          "unlock_pending",
          "recovery_pending",
          "recovery_failed",
        ].includes(value.status)
      )
        migrated.status = "locked";
      if (
        migrated.status === "unlock_pending" &&
        !Number.isFinite(value.unlockRequestedAt)
      ) {
        migrated.status = "locked";
        migrated.unlockRequestedAt = null;
      }
      sessions[sessionId] = migrated;
    }
    return sessions;
  }

  function findSessionIdByTab(sessions, tabId) {
    return (
      Object.keys(sessions).find((id) => sessions[id].tabId === tabId) || null
    );
  }

  function makeSession({
    tabId,
    url,
    mode,
    durationMs,
    position,
    now = Date.now(),
    sessionId = crypto.randomUUID(),
  }) {
    const isTimer = mode === "timer";
    const duration = Number(durationMs);
    return {
      sessionId,
      tabId,
      originalUrl: url,
      lastKnownUrl: url,
      mode: isTimer ? "timer" : "indefinite",
      status: "locked",
      startedAt: now,
      endsAt: isTimer
        ? now +
          Math.min(12 * 60 * 60_000, Math.max(60_000, duration || 25 * 60_000))
        : null,
      recoveryEnabled: true,
      position:
        position &&
        Number.isFinite(position.right) &&
        Number.isFinite(position.bottom)
          ? { right: position.right, bottom: position.bottom }
          : { right: 20, bottom: 20 },
      unlockRequestedAt: null,
      recoveryAttemptId: null,
    };
  }

  function unlockRemainingMs(session, now = Date.now(), delayMs = 10_000) {
    if (
      !Number.isFinite(session.unlockRequestedAt) ||
      !Number.isFinite(now) ||
      !Number.isFinite(delayMs) ||
      delayMs < 0
    )
      return Infinity;
    return Math.max(0, session.unlockRequestedAt + delayMs - now);
  }

  globalThis.ViktorSessionModel = {
    STORAGE_KEY,
    normalizeSessions,
    findSessionIdByTab,
    makeSession,
    unlockRemainingMs,
  };
})();
