(() => {
  if (window.__viktorInjected) return;
  window.__viktorInjected = true;
  let session = null;
  let panelOpen = false;
  let unlockTimer = null;
  let unlockReady = false;
  let unlockDeadline = null;
  let timerFinalizing = false;

  const head = document.createElement('button');
  head.id = 'viktor-head';
  head.type = 'button';
  head.setAttribute('aria-label', 'Abrir Viktor');
  head.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="7" y="8" width="50" height="48" rx="12"/><path class="eye" d="M16 25 L29 29 L27 38 Q18 37 16 25Z M48 25 L35 29 L37 38 Q46 37 48 25Z"/><path class="mouth" d="M22 45 L28 42 L32 45 L36 42 L42 45"/></svg>`;
  const panel = document.createElement('section');
  panel.id = 'viktor-panel';
  panel.innerHTML = `
    <header><div><strong>Viktor</strong><small id="viktor-status">Pronto para proteger seu foco.</small></div><button id="viktor-close" aria-label="Fechar painel">×</button></header>
    <div id="viktor-setup">
      <label class="viktor-option"><input type="radio" name="viktor-mode" value="indefinite" checked><span><b>Tempo indefinido</b><small>Desbloqueie manualmente.</small></span></label>
      <label class="viktor-option"><input type="radio" name="viktor-mode" value="timer"><span><b>Cronômetro</b><small>Escolha a duração da sessão.</small></span></label>
      <div id="viktor-duration"><label for="viktor-minutes">Duração (minutos)</label><input id="viktor-minutes" type="number" min="1" max="720" value="25"></div>
      <button class="viktor-primary" id="viktor-start">Bloquear página</button>
    </div>
    <div id="viktor-locked" hidden>
      <div class="viktor-clock" id="viktor-clock">Protegido</div>
      <p id="viktor-message">Esta página está protegida. Continue com sua tarefa.</p>
      <button class="viktor-secondary" id="viktor-unlock">Solicitar desbloqueio</button>
      <p class="viktor-hint" id="viktor-wait" hidden></p>
    </div>
    <div id="viktor-notice" role="status" hidden></div>`;
  document.documentElement.append(head, panel);

  const $ = id => panel.querySelector('#' + id);
  const send = message => chrome.runtime.sendMessage(message);
  function showNotice(text) {
    $('viktor-notice').textContent = text;
    $('viktor-notice').hidden = false;
    setTimeout(() => { $('viktor-notice').hidden = true; }, 4500);
  }
  function render() {
    head.classList.toggle('is-locked', !!session);
    $('viktor-setup').hidden = !!session;
    $('viktor-locked').hidden = !session;
    $('viktor-status').textContent = session ? 'Protegendo sua atenção.' : 'Pronto para proteger seu foco.';
    if (session) updateClock();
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
        if (!result?.session) {
          session = null;
          render();
          showNotice('Missão cumprida! Sua sessão terminou.');
        } else {
          session = result.session;
        }
      }).catch(() => {}).finally(() => { timerFinalizing = false; });
    }
  }
  function setPanel(open) {
    if (open && session) {
      void send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
        if (panelOpen && result?.session?.sessionId === session?.sessionId) {
          session = result.session;
          if (session.status === 'unlock_pending') showUnlockWait(result.unlockRemainingMs || 0);
        }
      }).catch(() => showNotice('Não foi possível atualizar o estado da sessão.'));
    }
    if (!open && panelOpen && session?.status === 'unlock_pending') {
      void send({ type: 'VIKTOR_CANCEL_UNLOCK' }).then(result => {
        if (!result?.ok || !session) return;
        session.status = 'locked';
        session.unlockRequestedAt = null;
        resetUnlockUi();
      }).catch(() => showNotice('Não foi possível cancelar o pedido. Abra o painel para conferir o estado.'));
    }
    panelOpen = open;
    panel.classList.toggle('is-open', open);
  }
  function resetUnlockUi() {
    if (unlockTimer) clearInterval(unlockTimer);
    unlockTimer = null;
    unlockReady = false;
    unlockDeadline = null;
    $('viktor-wait').hidden = true;
    $('viktor-unlock').textContent = 'Solicitar desbloqueio';
    $('viktor-unlock').disabled = false;
  }
  function showUnlockWait(remainingMs) {
    unlockDeadline = Date.now() + remainingMs;
    $('viktor-wait').hidden = false;
    $('viktor-unlock').disabled = true;
    $('viktor-unlock').textContent = 'Aguardando…';
    const tick = () => {
      const seconds = Math.ceil(Math.max(0, unlockDeadline - Date.now()) / 1000);
      if (seconds > 0) $('viktor-wait').textContent = `Aguarde ${seconds} segundos para confirmar.`;
      else {
        if (unlockTimer) clearInterval(unlockTimer);
        unlockTimer = null;
        unlockReady = true;
        $('viktor-wait').textContent = 'Agora você pode confirmar o desbloqueio.';
        $('viktor-unlock').textContent = 'Confirmar desbloqueio';
        $('viktor-unlock').disabled = false;
      }
    };
    tick();
    if (!unlockReady) unlockTimer = setInterval(tick, 250);
  }
  head.addEventListener('click', () => setPanel(!panelOpen));
  $('viktor-close').addEventListener('click', () => setPanel(false));
  panel.querySelectorAll('input[name="viktor-mode"]').forEach(r => r.addEventListener('change', () => {
    $('viktor-duration').hidden = panel.querySelector('input[name="viktor-mode"]:checked').value !== 'timer';
  }));
  $('viktor-duration').hidden = true;

  $('viktor-start').addEventListener('click', async () => {
    const mode = panel.querySelector('input[name="viktor-mode"]:checked').value;
    const minutes = Math.min(720, Math.max(1, Number($('viktor-minutes').value) || 25));
      let result;
      try { result = await send({ type: 'VIKTOR_START', mode, durationMs: minutes * 60000, position: { right: 20, bottom: 20 } }); }
      catch { showNotice('Falha ao iniciar a sessão. Tente novamente.'); return; }
    if (result?.ok) { session = result.session; render(); setPanel(false); showNotice('Viktor ativado. Seu foco está protegido.'); }
    else showNotice(result?.error || 'Não foi possível iniciar a sessão nesta página.');
  });

  $('viktor-unlock').addEventListener('click', async () => {
    if (unlockReady) {
      let result;
      try { result = await send({ type: 'VIKTOR_UNLOCK' }); }
      catch { showNotice('Falha ao confirmar o desbloqueio. Tente novamente.'); return; }
      if (!result?.ok) { showNotice(result?.error || 'Não foi possível desbloquear.'); return; }
      session = null; unlockReady = false; render(); $('viktor-wait').hidden = true;
      $('viktor-unlock').textContent = 'Solicitar desbloqueio';
      $('viktor-unlock').disabled = false;
      showNotice('Página desbloqueada.');
      return;
    }
    let result;
    try { result = await send({ type: 'VIKTOR_REQUEST_UNLOCK' }); }
    catch { showNotice('Falha ao solicitar o desbloqueio. Tente novamente.'); return; }
    if (!result?.ok) { showNotice(result?.error || 'Não foi possível solicitar o desbloqueio.'); return; }
    session.status = 'unlock_pending';
    session.unlockRequestedAt = Date.now() - (10_000 - result.remainingMs);
    showUnlockWait(result.remainingMs);
  });

  chrome.runtime.onMessage.addListener(message => {
    if (message.type === 'VIKTOR_TOGGLE') setPanel(!panelOpen);
    if (message.type === 'VIKTOR_EXIT_ATTEMPT') {
      showNotice('Ei! Esta página está protegida pelo Viktor. Volte para sua tarefa.');
      head.classList.add('is-reacting');
      setTimeout(() => head.classList.remove('is-reacting'), 1200);
    }
    if (message.type === 'VIKTOR_EXPIRED') {
      session = null; render(); showNotice('Missão cumprida! O tempo acabou.');
    }
    if (message.type === 'VIKTOR_UNLOCK_READY' && session?.sessionId === message.sessionId && panelOpen) showUnlockWait(0);
    if (message.type === 'VIKTOR_UNLOCKED' && session?.sessionId === message.sessionId) {
      session = null; resetUnlockUi(); render(); showNotice('Página desbloqueada.');
    }
  });

  // Proteção inicial contra navegação por links e formulários na mesma aba.
  document.addEventListener('click', event => {
    if (!session) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const target = link.getAttribute('target');
    const destination = new URL(link.href, location.href);
    if ((!target || target === '_self') && destination.href !== location.href) {
      event.preventDefault(); event.stopImmediatePropagation();
      showNotice('Ei! Ainda não. Esta página está protegida pelo Viktor.');
      head.classList.add('is-reacting'); setTimeout(() => head.classList.remove('is-reacting'), 1200);
    }
  }, true);
  document.addEventListener('submit', event => {
    if (!session) return;
    const form = event.target;
    const action = form.getAttribute('action');
    if (action && new URL(action, location.href).href !== location.href) {
      event.preventDefault(); event.stopImmediatePropagation();
      showNotice('Este formulário tentaria sair da página protegida.');
    }
  }, true);
  document.addEventListener('keydown', event => {
    if (session && event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault(); event.stopImmediatePropagation();
      showNotice('Ei! Ainda não. O Viktor está protegendo esta página.');
    }
  }, true);

  send({ type: 'VIKTOR_GET_SESSION' }).then(result => {
    session = result?.session || null;
    render();
    if (session?.status === 'unlock_pending') showUnlockWait(result.unlockRemainingMs || 0);
  }).catch(() => showNotice('Não foi possível recuperar o estado da sessão.'));
  setInterval(updateClock, 1000);
})();
