const STORAGE_KEY = 'viktorSessions';
const ALARM_PREFIX = 'viktor-session-';

async function readSessions() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY] || {};
}
async function writeSessions(sessions) {
  await chrome.storage.local.set({ [STORAGE_KEY]: sessions });
}
function isSupportedUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !isSupportedUrl(tab.url)) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'VIKTOR_TOGGLE' });
  } catch {
    // Algumas páginas especiais do Chrome não permitem content scripts.
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    const tabId = sender.tab?.id;
    if (message.type === 'VIKTOR_GET_SESSION') {
      const sessions = await readSessions();
      sendResponse({ session: tabId != null ? sessions[String(tabId)] || null : null });
      return;
    }
    if (message.type === 'VIKTOR_START' && tabId != null) {
      const tab = await chrome.tabs.get(tabId);
      if (!isSupportedUrl(tab.url)) return sendResponse({ ok: false, error: 'Página não compatível.' });
      const session = {
        sessionId: crypto.randomUUID(), tabId,
        originalUrl: tab.url,
        mode: message.mode === 'timer' ? 'timer' : 'indefinite',
        status: 'locked',
        startedAt: Date.now(),
        endsAt: message.mode === 'timer' ? Date.now() + Math.max(60_000, Number(message.durationMs) || 25 * 60_000) : null,
        position: message.position || { right: 20, bottom: 20 }
      };
      const sessions = await readSessions();
      sessions[String(tabId)] = session;
      await writeSessions(sessions);
      if (session.endsAt) await chrome.alarms.create(ALARM_PREFIX + session.sessionId, { when: session.endsAt });
      sendResponse({ ok: true, session });
      return;
    }
    if (message.type === 'VIKTOR_UNLOCK' && tabId != null) {
      const sessions = await readSessions();
      const session = sessions[String(tabId)];
      if (session) {
        delete sessions[String(tabId)];
        await writeSessions(sessions);
        if (session.endsAt) await chrome.alarms.clear(ALARM_PREFIX + session.sessionId);
      }
      sendResponse({ ok: true });
      return;
    }
    if (message.type === 'VIKTOR_UPDATE_POSITION' && tabId != null) {
      const sessions = await readSessions();
      if (sessions[String(tabId)]) {
        sessions[String(tabId)].position = message.position;
        await writeSessions(sessions);
      }
      sendResponse({ ok: true });
      return;
    }
    sendResponse({ ok: false, error: 'Mensagem desconhecida.' });
  })().catch(error => sendResponse({ ok: false, error: error.message }));
  return true;
});

// O alarme é uma proteção adicional. O horário final persistido continua sendo a fonte da verdade.
chrome.alarms.onAlarm.addListener(async alarm => {
  if (!alarm.name.startsWith(ALARM_PREFIX)) return;
  const sessions = await readSessions();
  for (const [tabId, session] of Object.entries(sessions)) {
    if (ALARM_PREFIX + session.sessionId === alarm.name && session.endsAt <= Date.now()) {
      delete sessions[tabId];
      try { await chrome.tabs.sendMessage(Number(tabId), { type: 'VIKTOR_EXPIRED' }); } catch {}
    }
  }
  await writeSessions(sessions);
});

// Reconstrói alarmes após reinício do service worker/navegador.
async function restoreAlarms() {
  const sessions = await readSessions();
  for (const [tabId, session] of Object.entries(sessions)) {
    if (session.endsAt && session.endsAt <= Date.now()) {
      delete sessions[tabId];
      try { await chrome.tabs.sendMessage(Number(tabId), { type: 'VIKTOR_EXPIRED' }); } catch {}
    } else if (session.endsAt) {
      await chrome.alarms.create(ALARM_PREFIX + session.sessionId, { when: session.endsAt });
    }
  }
  await writeSessions(sessions);
}
chrome.runtime.onStartup.addListener(restoreAlarms);
chrome.runtime.onInstalled.addListener(restoreAlarms);

// Melhor esforço: ao detectar navegação de documento para outro endereço, retorna ao endereço protegido.
chrome.webNavigation.onCommitted.addListener(async details => {
  if (details.frameId !== 0) return;
  const sessions = await readSessions();
  const session = sessions[String(details.tabId)];
  if (!session || session.status !== 'locked') return;
  if (details.url === session.originalUrl) return;
  try {
    await chrome.tabs.update(details.tabId, { url: session.originalUrl });
    await chrome.tabs.sendMessage(details.tabId, { type: 'VIKTOR_EXIT_ATTEMPT' });
  } catch {}
});

// Recupera uma aba fechada quando possível. Não impede o fechamento original.
chrome.tabs.onRemoved.addListener(async tabId => {
  const sessions = await readSessions();
  const session = sessions[String(tabId)];
  if (!session || !isSupportedUrl(session.originalUrl)) return;
  delete sessions[String(tabId)];
  await writeSessions(sessions);
  try {
    const newTab = await chrome.tabs.create({ url: session.originalUrl, active: true });
    session.tabId = newTab.id;
    sessions[String(newTab.id)] = session;
    await writeSessions(sessions);
  } catch {
    // Se a restauração falhar, a sessão permanece encerrada em vez de criar um loop.
  }
});
