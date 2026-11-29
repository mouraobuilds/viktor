(() => {
  const STORAGE_KEY = 'viktorSessions';

  function normalizeSessions(stored) {
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
    const sessions = {};
    for (const [key, value] of Object.entries(stored)) {
      if (!value || typeof value !== 'object') continue;
      const sessionId = typeof value.sessionId === 'string' && value.sessionId
        ? value.sessionId
        : crypto.randomUUID();
      const migrated = {
        status: 'locked',
        unlockRequestedAt: null,
        recoveryAttemptId: null,
        ...value,
        sessionId,
        tabId: Number.isInteger(value.tabId) ? value.tabId : Number.isInteger(Number(key)) ? Number(key) : null
      };
      if (value.status === 'unlock_pending' && !Number.isFinite(value.unlockRequestedAt)) {
        migrated.status = 'locked';
        migrated.unlockRequestedAt = null;
      }
      sessions[sessionId] = migrated;
    }
    return sessions;
  }

  function findSessionIdByTab(sessions, tabId) {
    return Object.keys(sessions).find(id => sessions[id].tabId === tabId) || null;
  }

  function makeSession({ tabId, url, mode, durationMs, position, now = Date.now(), sessionId = crypto.randomUUID() }) {
    const isTimer = mode === 'timer';
    const duration = Number(durationMs);
    return {
      sessionId,
      tabId,
      originalUrl: url,
      lastKnownUrl: url,
      mode: isTimer ? 'timer' : 'indefinite',
      status: 'locked',
      startedAt: now,
      endsAt: isTimer ? now + Math.min(12 * 60 * 60_000, Math.max(60_000, duration || 25 * 60_000)) : null,
      recoveryEnabled: true,
      position: position || { right: 20, bottom: 20 },
      unlockRequestedAt: null,
      recoveryAttemptId: null
    };
  }

  function unlockRemainingMs(session, now = Date.now(), delayMs = 10_000) {
    if (!Number.isFinite(session.unlockRequestedAt)) return 0;
    return Math.max(0, session.unlockRequestedAt + delayMs - now);
  }

  globalThis.ViktorSessionModel = { STORAGE_KEY, normalizeSessions, findSessionIdByTab, makeSession, unlockRemainingMs };
})();