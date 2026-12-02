(() => {
  if (window.__viktorInjected) return;
  window.__viktorInjected = true;
  let session = null;
  let uiCatalog;
  let uiReady = false;
  let selectedLocale = null;
  const t = (key, substitutions) => ViktorUiCatalog.getMessage(uiCatalog, key, substitutions);
  let panelOpen = false;
  let unlockTimer = null;
  let unlockReady = false;
  let unlockDeadline = null;
  let timerFinalizing = false;
  let dragging = null;
  let dragMoved = false;
  let suppressHeadClick = false;
  let savePositionTimer = null;
  let visible = false;
  let visibleBeforeFullscreen = false;
  let lastPosition = { left: innerWidth - 74, top: innerHeight - 74 };
  let resizing = false;

  const head = document.createElement('button');
  head.id = 'viktor-head';
  head.type = 'button';
  head.setAttribute('aria-haspopup', 'dialog');
  head.setAttribute('aria-expanded', 'false');
  const mascot = document.createElement('img');
  mascot.id = 'viktor-mascot';
  mascot.alt = '';
  mascot.draggable = false;
  mascot.setAttribute('aria-hidden', 'true');
  head.append(mascot);
  const panel = document.createElement('section');
  panel.id = 'viktor-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '');
  panel.innerHTML = `
    <header><div><strong id="viktor-title"></strong><small id="viktor-status"></small></div><div class="viktor-header-actions"><button id="viktor-settings-toggle" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4l1 3 3-1 3 3-2 3 3 2-1 4-3 0-1 4h-4l-1-3-3 1-3-3 2-3-3-2 1-4 3 0z"/><path d="M12 8v8M8 12h8"/></svg></button><button id="viktor-close" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3l8 7 8-7 1 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/></svg></button></div></header>
    <section id="viktor-settings" hidden><label id="viktor-language-label" for="viktor-language"></label><select id="viktor-language"></select><p id="viktor-settings-status" role="status" hidden></p></section>
    <div id="viktor-setup">
      <label class="viktor-option"><input type="radio" name="viktor-mode" value="indefinite" checked><span><b id="viktor-indefinite-label"></b><small id="viktor-indefinite-description"></small></span></label>
      <label class="viktor-option"><input type="radio" name="viktor-mode" value="timer"><span><b id="viktor-timer-label"></b><small id="viktor-timer-description"></small></span></label>
      <div id="viktor-duration"><label id="viktor-duration-label" for="viktor-minutes"></label><input id="viktor-minutes" type="number" min="1" max="720" value="25"></div>
      <button class="viktor-primary" id="viktor-start"></button>
    </div>
    <div id="viktor-locked" hidden>
      <div class="viktor-clock" id="viktor-clock"></div>
      <p id="viktor-message"></p>
      <button class="viktor-secondary" id="viktor-unlock"></button>
      <p class="viktor-hint" id="viktor-wait" hidden></p>
    </div>
    <div id="viktor-notice" role="status" hidden></div>
    <div id="viktor-support"><a id="viktor-support-link" href="https://ko-fi.com/mouraobuilds" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true" class="viktor-support-icon"><path d="M6 4h12v2h-4v8h4v2H6v-2H2v-2ZM8 16h8v2H8Z" fill="currentColor"/></svg><span id="viktor-support-text"></span></a></div>`;
  document.documentElement.append(head, panel);

  const $ = id => panel.querySelector('#' + id);
  const applyCatalog = () => {
    head.setAttribute('aria-label', t('panel.mascotOpen'));
    panel.setAttribute('aria-label', t('panel.panelLabel'));
    $('viktor-title').textContent = t('panel.title');
    $('viktor-indefinite-label').textContent = t('panel.indefiniteMode');
    $('viktor-indefinite-description').textContent = t('panel.manualUnlockDescription');
    $('viktor-timer-label').textContent = t('panel.timerMode');
    $('viktor-timer-description').textContent = t('panel.timerDescription');
    $('viktor-duration-label').textContent = t('panel.durationLabel');
    $('viktor-start').textContent = t('panel.start');
    $('viktor-clock').textContent = t('panel.protected');
    $('viktor-message').textContent = t('panel.protectedMessage');
    $('viktor-unlock').textContent = t('panel.requestUnlock');
    $('viktor-close').setAttribute('aria-label', t('panel.closePanel'));
    $('viktor-settings-toggle').setAttribute('aria-label', t('common.settings'));
    $('viktor-settings-toggle').title = t('common.settings');
    $('viktor-settings').setAttribute('aria-label', t('common.settings'));
    $('viktor-language-label').textContent = t('common.language');
    $('viktor-settings-status').textContent = t('common.settingsSaved');
    $('viktor-support-text').textContent = t('common.support');
    const language = $('viktor-language');
    language.replaceChildren(...ViktorUiCatalog.AVAILABLE_LOCALES.map(({ code, nativeName }) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = nativeName;
      return option;
    }));
    language.value = selectedLocale || uiCatalog.locale;
  };
  const send = async message => {
    try {
      const response = await chrome.runtime.sendMessage(message);
      if (chrome.runtime.lastError) throw new Error(chrome.runtime.lastError.message);
      return response;
    } catch (error) {
      if (/extension context invalidated/i.test(error?.message || '')) return null;
      throw error;
    }
  };
  const isCurrentContext = () => {
    try { return Boolean(chrome.runtime?.id && document.documentElement.contains(panel)); }
    catch { return false; }
  };
  const canConfirmUnlock = ViktorUnlockState.canConfirmUnlock;
  const toViewportPosition = ViktorPositionModel.toViewportPosition;
  const { shouldBlockLink, shouldBlockForm } = ViktorNavigationPolicy;
  const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
  const getPosition = () => {
    const rect = head.getBoundingClientRect();
    const position = toViewportPosition({ left: rect.left, top: rect.top }, rect.width, rect.height, innerWidth, innerHeight);
    lastPosition = { left: position.left, top: position.top };
    return { right: position.right, bottom: position.bottom };
  };
  function applyPosition(position) {
    if (!position || !Number.isFinite(position.right) || !Number.isFinite(position.bottom)) return;
    const rect = head.getBoundingClientRect();
    const normalized = toViewportPosition({
      left: innerWidth - position.right - rect.width,
      top: innerHeight - position.bottom - rect.height
    }, rect.width, rect.height, innerWidth, innerHeight);
    if (head.style.right === `${normalized.right}px` && head.style.bottom === `${normalized.bottom}px`) return;
    lastPosition = { left: normalized.left, top: normalized.top };
    head.style.left = 'auto';
    head.style.top = 'auto';
    head.style.right = `${normalized.right}px`;
    head.style.bottom = `${normalized.bottom}px`;
    panel.style.right = `${normalized.right + rect.width + 12}px`;
    panel.style.bottom = `${normalized.bottom}px`;
  }
  function persistPosition() {
    if (!isCurrentContext() || resizing || document.fullscreenElement) return;
    const position = getPosition();
    if (session) {
      void send({ type: 'VIKTOR_UPDATE_POSITION', position }).catch(() => {});
    } else {
      try { void chrome.storage.local.set({ [`viktorPosition:${location.origin}`]: position }).catch(() => {}); } catch {}
    }
  }
  function schedulePositionSave() {
    clearTimeout(savePositionTimer);
    savePositionTimer = setTimeout(persistPosition, 180);
  }
  const setSession = value => {
    session = value;
    if (session?.position) applyPosition(session.position);
    if (session?.status !== 'unlock_pending') resetUnlockUi();
    render();
    if (session?.status === 'unlock_pending' && panelOpen) {
      const deadline = Number.isFinite(session.unlockRequestedAt) ? session.unlockRequestedAt + 10_000 : NaN;
      showUnlockWait(Number.isFinite(deadline) ? Math.max(0, deadline - Date.now()) : NaN);
    }
  };
  function showNotice(text) {
    $('viktor-notice').textContent = text;
    $('viktor-notice').hidden = false;
    setTimeout(() => { if (isCurrentContext()) $('viktor-notice').hidden = true; }, 4500);
  }
  const initializeUi = async () => {
    try {
      uiCatalog = await ViktorUiCatalog.loadPreferredUiCatalog();
      if (!isCurrentContext()) return;
      selectedLocale = uiCatalog.locale;
      applyCatalog();
      uiReady = true;
      await send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
        if (!isCurrentContext() || !result) return;
        setSession(result.session || null);
        if (result.session) visible = true;
        const positionKey = `viktorPosition:${location.origin}`;
        if (result.session?.position) applyPosition(result.session.position);
        else void chrome.storage.local.get(positionKey).then(data => {
          if (!isCurrentContext() || session) return;
          if (data[positionKey]) applyPosition(data[positionKey]);
          render();
        }).catch(() => {});
        render();
        if (session?.status === 'unlock_pending') showUnlockWait(result.unlockRemainingMs || 0);
      }).catch(() => { if (isCurrentContext()) showNotice(t('errors.sessionState')); });
      setInterval(() => { if (isCurrentContext()) updateClock(); }, 1000);
    } catch (error) {
      console.error('Viktor UI catalog failed to load', error);
      panel.remove();
      head.remove();
      window.__viktorInjected = false;
    }
  };
  function render() {
    head.classList.toggle('is-locked', !!session);
    mascot.src = chrome.runtime.getURL(`assets/icon-${session ? 'locked' : 'ready'}.svg`);
    const hidden = !visible || Boolean(document.fullscreenElement);
    head.classList.toggle('viktor-hidden', hidden);
    panel.classList.toggle('viktor-hidden', hidden);
    head.setAttribute('aria-label', session ? t('panel.mascotLocked') : t('panel.mascotOpen'));
    $('viktor-setup').hidden = !!session;
    $('viktor-locked').hidden = !session;
    if (!uiReady) return;
    $('viktor-status').textContent = session ? t('panel.lockedStatus') : t('panel.readyStatus');
    $('viktor-settings-toggle').setAttribute('aria-label', t('common.settings'));
    $('viktor-settings-toggle').title = t('common.settings');
    $('viktor-settings').setAttribute('aria-label', t('common.settings'));
    $('viktor-language-label').textContent = t('common.language');
    $('viktor-settings-status').textContent = t('common.settingsSaved');
    $('viktor-support-text').textContent = t('common.support');
    const language = $('viktor-language');
    language.replaceChildren(...ViktorUiCatalog.AVAILABLE_LOCALES.map(({ code, nativeName }) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = nativeName;
      return option;
    }));
    language.value = selectedLocale || uiCatalog.locale;
    $('viktor-unlock').textContent = session?.status === 'unlock_pending' && unlockReady
      ? t('panel.confirmUnlock')
      : session?.status === 'unlock_pending' ? t('panel.waiting') : t('panel.requestUnlock');
    if (!session || session.status !== 'unlock_pending') $('viktor-wait').hidden = true;
    if (session) updateClock();
  }
  async function changeLocale(locale, persist = true) {
    if (!ViktorUiCatalog.AVAILABLE_LOCALES.some(entry => entry.code === locale)) return;
    const previousLocale = selectedLocale || uiCatalog?.locale || ViktorUiCatalog.DEFAULT_LOCALE;
    try {
      uiCatalog = await ViktorUiCatalog.loadUiCatalog(locale);
      if (!isCurrentContext()) return;
      selectedLocale = locale;
      applyCatalog();
      if (persist) await chrome.storage.local.set({ [ViktorUiCatalog.LOCALE_STORAGE_KEY]: locale });
      if (uiReady) {
        render();
        if (session?.status === 'unlock_pending' && unlockDeadline != null) {
          const remaining = Math.max(0, unlockDeadline - Date.now());
          $('viktor-wait').textContent = remaining > 0
            ? t('panel.waitSeconds', { seconds: Math.ceil(remaining / 1000) })
            : t('panel.unlockReady');
        }
        $('viktor-settings-status').textContent = t('common.settingsSaved');
        $('viktor-settings-status').hidden = !persist;
      }
    } catch {
      if (!isCurrentContext() || !uiReady) return;
      if (persist) {
        selectedLocale = previousLocale;
        uiCatalog = await ViktorUiCatalog.loadUiCatalog(previousLocale);
        applyCatalog();
        render();
        $('viktor-settings-status').textContent = t('common.settingsSaveFailed');
        $('viktor-settings-status').hidden = false;
      }
    }
  }
  function updateClock() {
    if (!session) return;
    if (!session.endsAt) { $('viktor-clock').textContent = '∞'; return; }
    const left = Math.max(0, session.endsAt - Date.now());
    const mins = Math.floor(left / 60000).toString().padStart(2, '0');
    const secs = Math.floor((left % 60000) / 1000).toString().padStart(2, '0');
    $('viktor-clock').textContent = `${mins}:${secs}`;
    if (left <= 0 && !timerFinalizing) {
      timerFinalizing = true;
      send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
        if (!isCurrentContext() || !result) return;
        if (!result?.session) {
          setSession(null);
        showNotice(t('notices.taskComplete'));
        } else {
          setSession(result.session);
        }
      }).catch(() => {}).finally(() => { timerFinalizing = false; });
    }
  }
  function setPanel(open) {
    if (open) visible = true;
    if (open) {
      void send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
        if (!isCurrentContext() || !result) return;
        if (!panelOpen) {
          if (result.session?.status !== 'unlock_pending' && session?.status === 'unlock_pending') setSession(result.session || null);
          return;
        }
        setSession(result.session || null);
        if (session?.status === 'unlock_pending') showUnlockWait(result.unlockRemainingMs || 0);
      }).catch(() => { if (isCurrentContext()) showNotice(t('errors.stateRefresh')); });
    }
    if (!open && panelOpen && session?.status === 'unlock_pending') {
      void send({ type: 'VIKTOR_CANCEL_UNLOCK' }).then(result => {
        if (!isCurrentContext() || !result?.ok || !session) return;
        setSession({ ...session, status: 'locked', unlockRequestedAt: null });
      }).catch(() => { if (isCurrentContext()) showNotice(t('errors.cancelUnlock')); });
    }
    panelOpen = open;
    panel.classList.toggle('is-open', open);
    head.setAttribute('aria-expanded', String(open));
    render();
  }
  function resetUnlockUi() {
    if (unlockTimer) clearInterval(unlockTimer);
    unlockTimer = null;
    unlockReady = false;
    unlockDeadline = null;
    $('viktor-wait').hidden = true;
    $('viktor-unlock').textContent = t('panel.requestUnlock');
    $('viktor-unlock').disabled = false;
  }
  function showUnlockWait(remainingMs) {
    if (!session || session.status !== 'unlock_pending' || !Number.isFinite(remainingMs)) return;
    unlockDeadline = Date.now() + remainingMs;
    $('viktor-wait').hidden = false;
    $('viktor-unlock').disabled = true;
    $('viktor-unlock').textContent = t('panel.waiting');
    const tick = () => {
      const seconds = Math.ceil(Math.max(0, unlockDeadline - Date.now()) / 1000);
      if (seconds > 0) $('viktor-wait').textContent = t('panel.waitSeconds', { seconds });
      else {
        if (unlockTimer) clearInterval(unlockTimer);
        unlockTimer = null;
        void send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
          if (!isCurrentContext()) return;
        if (!result) return;
          if (result.session?.sessionId !== session?.sessionId || result.session?.status !== 'unlock_pending') {
            setSession(result.session || null);
            return;
          }
          if (!canConfirmUnlock(session, result)) {
            showUnlockWait(result.unlockRemainingMs);
            return;
          }
          unlockReady = true;
          $('viktor-wait').textContent = t('panel.unlockReady');
          $('viktor-unlock').textContent = t('panel.confirmUnlock');
          $('viktor-unlock').disabled = false;
        }).catch(() => {
          if (!isCurrentContext()) return;
          unlockReady = false;
          $('viktor-wait').textContent = t('panel.checkUnlock');
          $('viktor-unlock').textContent = t('panel.waiting');
          $('viktor-unlock').disabled = true;
        });
      }
    };
    tick();
    if (!unlockReady) unlockTimer = setInterval(tick, 250);
  }
  head.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const clickedControl = event.target.closest?.('input, select, textarea, a, #viktor-close, #viktor-settings-toggle, #viktor-start, #viktor-unlock');
    if (clickedControl) return;
    dragging = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, rect: head.getBoundingClientRect() };
    dragMoved = false;
    head.setPointerCapture(event.pointerId);
  });
  head.addEventListener('pointermove', event => {
    if (!dragging || dragging.pointerId !== event.pointerId) return;
    const dx = event.clientX - dragging.startX;
    const dy = event.clientY - dragging.startY;
    if (!dragMoved && Math.hypot(dx, dy) < 5) return;
    dragMoved = true;
    const position = toViewportPosition({ left: dragging.rect.left + dx, top: dragging.rect.top + dy }, dragging.rect.width, dragging.rect.height, innerWidth, innerHeight);
    const { left, top, right, bottom } = position;
    lastPosition = { left, top };
    head.style.left = 'auto';
    head.style.top = 'auto';
    head.style.right = `${right}px`;
    head.style.bottom = `${bottom}px`;
    panel.style.right = `${right + dragging.rect.width + 12}px`;
    panel.style.bottom = `${bottom}px`;
    head.classList.add('is-dragging');
  });
  const finishDrag = event => {
    if (!dragging || (event && dragging.pointerId !== event.pointerId)) return;
    if (dragMoved) {
      suppressHeadClick = true;
      schedulePositionSave();
      setTimeout(() => { suppressHeadClick = false; }, 50);
    }
    dragging = null;
    head.classList.remove('is-dragging');
  };
  head.addEventListener('pointerup', finishDrag);
  head.addEventListener('pointercancel', finishDrag);
  head.addEventListener('click', () => {
    if (suppressHeadClick) return;
    setPanel(!panelOpen);
  });
  head.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (panelOpen) setPanel(false);
  });
  window.addEventListener('resize', () => {
    if (resizing) return;
    resizing = true;
    requestAnimationFrame(() => {
      const rect = head.getBoundingClientRect();
      const bounded = toViewportPosition(lastPosition, rect.width, rect.height, innerWidth, innerHeight);
      lastPosition = { left: bounded.left, top: bounded.top };
      head.style.left = `${bounded.left}px`;
      head.style.top = `${bounded.top}px`;
      head.style.right = 'auto';
      head.style.bottom = 'auto';
      panel.style.right = `${bounded.right + rect.width + 12}px`;
      panel.style.bottom = `${bounded.bottom}px`;
      resizing = false;
    });
  });
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) {
      visibleBeforeFullscreen = visible;
      visible = false;
    } else {
      visible = visibleBeforeFullscreen || Boolean(session);
      const rect = head.getBoundingClientRect();
      const bounded = toViewportPosition(lastPosition, rect.width, rect.height, innerWidth, innerHeight);
      lastPosition = { left: bounded.left, top: bounded.top };
      head.style.left = `${bounded.left}px`;
      head.style.top = `${bounded.top}px`;
      head.style.right = 'auto';
      head.style.bottom = 'auto';
      panel.style.right = `${bounded.right + rect.width + 12}px`;
      panel.style.bottom = `${bounded.bottom}px`;
    }
    render();
  });
  $('viktor-close').addEventListener('click', () => setPanel(false));
  $('viktor-settings-toggle').addEventListener('click', () => {
    const settings = $('viktor-settings');
    settings.hidden = !settings.hidden;
    $('viktor-settings-toggle').setAttribute('aria-expanded', String(!settings.hidden));
  });
  $('viktor-language').addEventListener('change', event => { void changeLocale(event.target.value); });
  chrome.storage.onChanged.addListener((changes, areaName) => {
    const change = changes[ViktorUiCatalog.LOCALE_STORAGE_KEY];
    if (areaName === 'local' && change && change.newValue !== selectedLocale) {
      const locale = ViktorUiCatalog.AVAILABLE_LOCALES.some(entry => entry.code === change.newValue)
        ? change.newValue
        : ViktorUiCatalog.getLocale();
      void changeLocale(locale, false);
    }
  });
  panel.querySelectorAll('input[name="viktor-mode"]').forEach(r => r.addEventListener('change', () => {
    $('viktor-duration').hidden = panel.querySelector('input[name="viktor-mode"]:checked').value !== 'timer';
  }));
  $('viktor-duration').hidden = true;

  $('viktor-start').addEventListener('click', async () => {
    const mode = panel.querySelector('input[name="viktor-mode"]:checked').value;
    const minutes = Math.min(720, Math.max(1, Number($('viktor-minutes').value) || 25));
      let result;
      try { result = await send({ type: 'VIKTOR_START', mode, durationMs: minutes * 60000, position: getPosition() }); }
      catch { showNotice(t('errors.startSession')); return; }
    if (!isCurrentContext()) return;
    if (result?.ok) { setSession(result.session); setPanel(false); showNotice(t('notices.activated')); }
    else showNotice(result?.error || t('errors.requestUnlockFailed'));
  });

  $('viktor-unlock').addEventListener('click', async () => {
    if (unlockReady) {
      let result;
      try { result = await send({ type: 'VIKTOR_UNLOCK' }); }
      catch { showNotice(t('errors.confirmUnlock')); return; }
      if (!isCurrentContext()) return;
      if (!result?.ok) {
        showNotice(result?.error || t('errors.unlock'));
        const current = await send({ type: 'VIKTOR_GET_SESSION' }).catch(() => null);
        if (isCurrentContext() && current) {
          setSession(current.session || null);
          if (session?.status === 'unlock_pending') showUnlockWait(current.unlockRemainingMs);
        }
        return;
      }
      setSession(null);
      $('viktor-unlock').textContent = t('panel.requestUnlock');
      $('viktor-unlock').disabled = false;
      showNotice(t('notices.unlocked'));
      return;
    }
    let result;
    try { result = await send({ type: 'VIKTOR_REQUEST_UNLOCK' }); }
    catch { showNotice(t('errors.requestUnlock')); return; }
    if (!isCurrentContext()) return;
    if (!result?.ok) { showNotice(result?.error || t('errors.requestUnlockFailed')); return; }
    setSession({ ...session, status: 'unlock_pending', unlockRequestedAt: Date.now() - (10_000 - result.remainingMs) });
    showUnlockWait(result.remainingMs);
  });

  chrome.runtime.onMessage.addListener(message => {
    if (!isCurrentContext()) return;
    if (message.type === 'VIKTOR_STATE_CHANGED') {
      if (!message.sessionId || session?.sessionId === message.sessionId) {
        void send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
          if (!isCurrentContext() || !result) return;
          setSession(result.session || null);
          if (session?.status === 'unlock_pending') showUnlockWait(result.unlockRemainingMs);
        }).catch(() => {});
      }
    }
    if (message.type === 'VIKTOR_TOGGLE') {
      visible = !visible;
      if (!visible) {
        panelOpen = false;
        panel.classList.remove('is-open');
        head.setAttribute('aria-expanded', 'false');
      } else {
        const positionKey = `viktorPosition:${location.origin}`;
        void chrome.storage.local.get(positionKey).then(data => {
          if (!isCurrentContext() || !visible) return;
          if (session?.position) applyPosition(session.position);
          else if (data[positionKey]) applyPosition(data[positionKey]);
          else applyPosition({ right: 20, bottom: 20 });
          render();
        }).catch(() => {});
      }
      render();
    }
    if (message.type === 'VIKTOR_EXIT_ATTEMPT') {
      showNotice(t('notices.exitAttempt'));
      head.classList.add('is-reacting');
      setTimeout(() => head.classList.remove('is-reacting'), 1200);
    }
    if (message.type === 'VIKTOR_EXPIRED') {
      session = null; render(); showNotice(t('notices.expired'));
    }
    if (message.type === 'VIKTOR_UNLOCK_READY' && session?.sessionId === message.sessionId && session.status === 'unlock_pending' && panelOpen) {
      void send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
        if (!isCurrentContext() || !result) return;
        setSession(result.session || null);
        if (session?.status === 'unlock_pending') showUnlockWait(result.unlockRemainingMs || 0);
      }).catch(() => {});
    }
    if (message.type === 'VIKTOR_UNLOCKED' && session?.sessionId === message.sessionId) {
      setSession(null); showNotice(t('notices.unlocked'));
    }
  });
  window.addEventListener('pagehide', () => {
    clearTimeout(savePositionTimer);
    if (dragging) finishDrag();
    if (unlockTimer) clearInterval(unlockTimer);
    unlockTimer = null;
  }, { once: true });

  // Proteção inicial contra navegação por links e formulários na mesma aba.
  document.addEventListener('click', event => {
    if (!session) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    if (shouldBlockLink({
      currentUrl: location.href,
      href: link.href,
      target: link.getAttribute('target'),
      download: link.hasAttribute('download'),
      button: event.button,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey
    })) {
      event.preventDefault(); event.stopImmediatePropagation();
      showNotice(t('notices.exitAttempt'));
      head.classList.add('is-reacting'); setTimeout(() => head.classList.remove('is-reacting'), 1200);
    }
  }, true);
  document.addEventListener('submit', event => {
    if (!session) return;
    const form = event.target;
    const submitter = event.submitter;
    if (shouldBlockForm({
      currentUrl: location.href,
      action: form.action,
      target: form.target,
      submitterAction: submitter?.hasAttribute('formaction') ? submitter.formAction : null,
      submitterTarget: submitter?.hasAttribute('formtarget') ? submitter.formTarget : null
    })) {
      event.preventDefault(); event.stopImmediatePropagation();
      showNotice(t('notices.formExit'));
    }
  }, true);
  document.addEventListener('keydown', event => {
    if (session && event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault(); event.stopImmediatePropagation();
      showNotice(t('notices.shortcutExit'));
    }
  }, true);

  void initializeUi();
})();
