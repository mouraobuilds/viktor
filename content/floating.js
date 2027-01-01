(() => {
  if (window.__viktorInjected) return;
  window.__viktorInjected = true;
  let session = null;
  let uiCatalog;
  let uiReady = false;
  let selectedLocale = null;
  let keepAwakeEnabled = null;
  const t = (key, substitutions) =>
    ViktorUiCatalog.getMessage(uiCatalog, key, substitutions);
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

  const host = document.createElement("div");
  host.id = "viktor-host";
  host.style.position = "fixed";
  host.style.zIndex = "2147483647";
  host.style.inset = "0";
  host.style.pointerEvents = "none";
  host.style.visibility = "hidden";
  const shadowRoot = host.attachShadow({ mode: "closed" });
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = chrome.runtime.getURL("content/floating.css");
  stylesheet.addEventListener("load", () => {
    host.style.visibility = "";
    void initializeUi();
  });
  stylesheet.addEventListener("error", () => {
    host.remove();
    window.__viktorInjected = false;
  });
  shadowRoot.append(stylesheet);
  const head = document.createElement("button");
  head.id = "viktor-head";
  head.type = "button";
  head.setAttribute("aria-haspopup", "dialog");
  head.setAttribute("aria-expanded", "false");
  const mascot = document.createElement("img");
  mascot.id = "viktor-mascot";
  mascot.alt = "";
  mascot.draggable = false;
  mascot.setAttribute("aria-hidden", "true");
  head.append(mascot);
  const panel = document.createElement("section");
  panel.id = "viktor-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "");
  panel.innerHTML = `
    <header><div><strong id="viktor-title"></strong><small id="viktor-status"></small></div><div class="viktor-header-actions"><a id="viktor-support-link" href="https://ko-fi.com/mouraobuilds" target="_blank" rel="noopener" aria-label=""><svg viewBox="0 0 640 640" aria-hidden="true" class="viktor-support-icon"><path d="M313.8 139C403.6 139 426.8 140.1 460.1 143.4C538.2 151.2 583.7 199.4 583.7 268.6L583.7 277.5C583.7 341.8 536.6 394.4 472.9 399.9C467.9 416.5 460.1 433.1 449.6 449.8C425.2 487.5 376.5 535.1 286.7 535.1L269 535.1C195.9 535.1 139.3 503.5 105.5 445.9C75.6 395.5 71.7 339.5 71.7 264.7C71.7 191 116.1 151.1 168.1 144.5C207.4 139.5 256.2 139 313.8 139zM313.8 180.6C253.4 180.6 210.2 181.1 177.5 186.1C131.5 192.8 113.2 218.8 113.2 265.3L113.4 291C114.6 348.3 120.5 388.1 140.9 425.5C167.5 474.8 215.7 493.7 270.6 493.7L287.8 493.7C359.8 493.7 394.8 458.8 414.1 428.3C423.5 412.8 431.8 395.6 436.3 374L439.6 360.2L459.5 360.2C503.8 360.2 542.1 324.2 542.1 278.2L542.1 269.9C542.1 218.4 509.9 191.2 454 184.6C422.4 181.8 403.6 180.7 313.8 180.7zM331 233.2C369.2 233.2 395.8 264.8 395.8 300.2C395.8 332.9 377.5 361.2 353.7 383.3C338.7 398.3 314.4 413.8 297.8 423.8C293.4 426.6 287.8 428.2 281.1 428.2C275.6 428.2 270.6 426.5 265.6 423.8C249 413.8 224.6 398.3 209.1 383.3C187.3 362.5 169.9 336.4 167.8 306.3L167.6 300.2C167.6 264.7 193.1 233.2 231.9 233.2C254.6 233.2 270.7 244.8 281.2 260.9C292.8 244.8 308.4 233.2 331.1 233.2zM453.5 229.3C481.8 229.3 497.3 245.9 497.3 272.5C497.3 299.1 481.8 315.2 453.5 315.2C444.6 315.2 439.7 310.2 439.7 303.5L439.7 240.9C439.7 234.2 444.7 229.3 453.5 229.3z"/></svg></a><button id="viktor-settings-toggle" type="button" aria-expanded="false"><svg viewBox="0 0 640 640" aria-hidden="true"><path d="M259.1 73.5C262.1 58.7 275.2 48 290.4 48L350.2 48C365.4 48 378.5 58.7 381.5 73.5L396 143.5C410.1 149.5 423.3 157.2 435.3 166.3L503.1 143.8C517.5 139 533.3 145 540.9 158.2L570.8 210C578.4 223.2 575.7 239.8 564.3 249.9L511 297.3C511.9 304.7 512.3 312.3 512.3 320C512.3 327.7 511.8 335.3 511 342.7L564.4 390.2C575.8 400.3 578.4 417 570.9 430.1L541 481.9C533.4 495 517.6 501.1 503.2 496.3L435.4 473.8C423.3 482.9 410.1 490.5 396.1 496.6L381.7 566.5C378.6 581.4 365.5 592 350.4 592L290.6 592C275.4 592 262.3 581.3 259.3 566.5L244.9 496.6C230.8 490.6 217.7 482.9 205.6 473.8L137.5 496.3C123.1 501.1 107.3 495.1 99.7 481.9L69.8 430.1C62.2 416.9 64.9 400.3 76.3 390.2L129.7 342.7C128.8 335.3 128.4 327.7 128.4 320C128.4 312.3 128.9 304.7 129.7 297.3L76.3 249.8C64.9 239.7 62.3 223 69.8 209.9L99.7 158.1C107.3 144.9 123.1 138.9 137.5 143.7L205.3 166.2C217.4 157.1 230.6 149.5 244.6 143.4L259.1 73.5zM320.3 400C364.5 399.8 400.2 363.9 400 319.7C399.8 275.5 363.9 239.8 319.7 240C275.5 240.2 239.8 276.1 240 320.3C240.2 364.5 276.1 400.2 320.3 400z"/><path d="M12 8v8M8 12h8"/></svg></button><button id="viktor-close" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3l8 7 8-7 1 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/></svg></button></div></header>
    <section id="viktor-settings" hidden><label id="viktor-language-label" for="viktor-language"></label><select id="viktor-language"></select><p id="viktor-settings-status" role="status" hidden></p></section>
    <section id="viktor-power-settings" hidden><div class="viktor-option viktor-keep-awake-option"><label for="viktor-keep-awake"><input type="checkbox" id="viktor-keep-awake"><b id="viktor-keep-awake-label"></b></label><span class="viktor-keep-awake-help"><span id="viktor-keep-awake-help" aria-hidden="true">?</span><span id="viktor-keep-awake-description" role="tooltip"></span></span></div></section>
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
    `;
  shadowRoot.append(head, panel);
  document.documentElement.append(host);

  const $ = (id) => shadowRoot.querySelector("#" + id);
  const applyCatalog = () => {
    head.setAttribute("aria-label", t("panel.mascotOpen"));
    panel.setAttribute("aria-label", t("panel.panelLabel"));
    $("viktor-title").textContent = t("panel.title");
    $("viktor-indefinite-label").textContent = t("panel.indefiniteMode");
    $("viktor-indefinite-description").textContent = t(
      "panel.manualUnlockDescription",
    );
    $("viktor-timer-label").textContent = t("panel.timerMode");
    $("viktor-timer-description").textContent = t("panel.timerDescription");
    $("viktor-duration-label").textContent = t("panel.durationLabel");
    $("viktor-start").textContent = t("panel.start");
    $("viktor-clock").textContent = t("panel.protected");
    $("viktor-message").textContent = t("panel.protectedMessage");
    $("viktor-unlock").textContent = t("panel.requestUnlock");
    $("viktor-close").setAttribute("aria-label", t("panel.closePanel"));
    $("viktor-settings-toggle").setAttribute(
      "aria-label",
      t("common.settings"),
    );
    $("viktor-settings-toggle").title = t("common.settings");
    $("viktor-settings").setAttribute("aria-label", t("common.settings"));
    $("viktor-language-label").textContent = t("common.language");
    $("viktor-settings-status").textContent = t("common.settingsSaved");
    $("viktor-support-link").setAttribute("aria-label", t("common.support"));
    $("viktor-support-link").title = t("common.support");
    const language = $("viktor-language");
    language.replaceChildren(
      ...ViktorUiCatalog.AVAILABLE_LOCALES.map(({ code, nativeName }) => {
        const option = shadowRoot.ownerDocument.createElement("option");
        option.value = code;
        option.textContent = nativeName;
        return option;
      }),
    );
    language.value = selectedLocale || uiCatalog.locale;
    $("viktor-keep-awake-label").textContent = t("settings.keepAwake");
    $("viktor-keep-awake-description").textContent = t(
      "settings.keepAwakeDescription",
    );
  };
  const send = async (message) => {
    try {
      const response = await chrome.runtime.sendMessage(message);
      if (chrome.runtime.lastError)
        throw new Error(chrome.runtime.lastError.message);
      return response;
    } catch (error) {
      if (/extension context invalidated/i.test(error?.message || ""))
        return null;
      throw error;
    }
  };
  const isCurrentContext = () => {
    try {
      return Boolean(chrome.runtime?.id && host.isConnected);
    } catch {
      return false;
    }
  };
  const canConfirmUnlock = ViktorUnlockState.canConfirmUnlock;
  const toViewportPosition = ViktorPositionModel.toViewportPosition;
  const { shouldBlockLink, shouldBlockForm } = ViktorNavigationPolicy;
  const getPosition = () => {
    const rect = head.getBoundingClientRect();
    const position = toViewportPosition(
      { left: rect.left, top: rect.top },
      rect.width,
      rect.height,
      innerWidth,
      innerHeight,
    );
    lastPosition = { left: position.left, top: position.top };
    return { right: position.right, bottom: position.bottom };
  };
  function applyPosition(position) {
    if (
      !position ||
      !Number.isFinite(position.right) ||
      !Number.isFinite(position.bottom)
    )
      return;
    const rect = head.getBoundingClientRect();
    const normalized = toViewportPosition(
      {
        left: innerWidth - position.right - rect.width,
        top: innerHeight - position.bottom - rect.height,
      },
      rect.width,
      rect.height,
      innerWidth,
      innerHeight,
    );
    if (
      head.style.right === `${normalized.right}px` &&
      head.style.bottom === `${normalized.bottom}px`
    )
      return;
    lastPosition = { left: normalized.left, top: normalized.top };
    head.style.left = "auto";
    head.style.top = "auto";
    head.style.right = `${normalized.right}px`;
    head.style.bottom = `${normalized.bottom}px`;
    panel.style.right = `${normalized.right + rect.width + 12}px`;
    panel.style.bottom = `${normalized.bottom}px`;
  }
  function persistPosition() {
    if (!isCurrentContext() || resizing || host.ownerDocument.fullscreenElement)
      return;
    const position = getPosition();
    if (session) {
      void send({ type: "VIKTOR_UPDATE_POSITION", position }).catch(() => {});
    } else {
      try {
        void chrome.storage.local
          .set({ [`viktorPosition:${location.origin}`]: position })
          .catch(() => {});
      } catch {
        // Storage may be unavailable after the extension context is invalidated.
      }
    }
  }
  function schedulePositionSave() {
    clearTimeout(savePositionTimer);
    savePositionTimer = setTimeout(persistPosition, 180);
  }
  const setSession = (value) => {
    session = value;
    if (session?.position) applyPosition(session.position);
    if (session?.status !== "unlock_pending") resetUnlockUi();
    render();
    if (session?.status === "unlock_pending" && panelOpen) {
      const deadline = Number.isFinite(session.unlockRequestedAt)
        ? session.unlockRequestedAt + 10_000
        : NaN;
      showUnlockWait(
        Number.isFinite(deadline) ? Math.max(0, deadline - Date.now()) : NaN,
      );
    }
  };
  function showNotice(text) {
    $("viktor-notice").textContent = text;
    $("viktor-notice").hidden = false;
    setTimeout(() => {
      if (isCurrentContext()) $("viktor-notice").hidden = true;
    }, 4500);
  }
  const initializeUi = async () => {
    try {
      uiCatalog = await ViktorUiCatalog.loadPreferredUiCatalog();
      if (!isCurrentContext()) return;
      selectedLocale = uiCatalog.locale;
      const keepAwakeData = await chrome.storage.local.get("viktorKeepAwake");
      keepAwakeEnabled = keepAwakeData["viktorKeepAwake"] !== false;
      applyCatalog();
      uiReady = true;
      await send({ type: "VIKTOR_GET_SESSION" })
        .then((result) => {
          if (!isCurrentContext() || !result) return;
          setSession(result.session || null);
          if (result.session) visible = true;
          const positionKey = `viktorPosition:${location.origin}`;
          if (result.session?.position) applyPosition(result.session.position);
          else
            void chrome.storage.local
              .get(positionKey)
              .then((data) => {
                if (!isCurrentContext() || session) return;
                if (data[positionKey]) applyPosition(data[positionKey]);
                render();
              })
              .catch(() => {});
          render();
          if (session?.status === "unlock_pending")
            showUnlockWait(result.unlockRemainingMs || 0);
        })
        .catch(() => {
          if (isCurrentContext()) showNotice(t("errors.sessionState"));
        });
      setInterval(() => {
        if (isCurrentContext()) updateClock();
      }, 1000);
    } catch (error) {
      console.error("Viktor UI catalog failed to load", error);
      host.remove();
      window.__viktorInjected = false;
    }
  };
  function render() {
    head.classList.toggle("is-locked", !!session);
    mascot.src = chrome.runtime.getURL(
      `assets/icon-${session ? "locked" : "ready"}.svg`,
    );
    const hidden = !visible || Boolean(host.ownerDocument.fullscreenElement);
    head.classList.toggle("viktor-hidden", hidden);
    panel.classList.toggle("viktor-hidden", hidden);
    head.setAttribute(
      "aria-label",
      session ? t("panel.mascotLocked") : t("panel.mascotOpen"),
    );
    $("viktor-setup").hidden = !!session;
    $("viktor-locked").hidden = !session;
    if (!uiReady) return;
    $("viktor-status").textContent = session
      ? t("panel.lockedStatus")
      : t("panel.readyStatus");
    $("viktor-settings-toggle").setAttribute(
      "aria-label",
      t("common.settings"),
    );
    $("viktor-settings-toggle").title = t("common.settings");
    $("viktor-settings").setAttribute("aria-label", t("common.settings"));
    $("viktor-language-label").textContent = t("common.language");
    $("viktor-settings-status").textContent = t("common.settingsSaved");
    $("viktor-support-link").setAttribute("aria-label", t("common.support"));
    $("viktor-support-link").title = t("common.support");
    const language = $("viktor-language");
    language.replaceChildren(
      ...ViktorUiCatalog.AVAILABLE_LOCALES.map(({ code, nativeName }) => {
        const option = shadowRoot.ownerDocument.createElement("option");
        option.value = code;
        option.textContent = nativeName;
        return option;
      }),
    );
    language.value = selectedLocale || uiCatalog.locale;
    $("viktor-keep-awake").checked = keepAwakeEnabled !== false;
    $("viktor-unlock").textContent =
      session?.status === "unlock_pending" && unlockReady
        ? t("panel.confirmUnlock")
        : session?.status === "unlock_pending"
          ? t("panel.waiting")
          : t("panel.requestUnlock");
    if (!session || session.status !== "unlock_pending")
      $("viktor-wait").hidden = true;
    if (session) updateClock();
  }
  async function changeLocale(locale, persist = true) {
    if (
      !ViktorUiCatalog.AVAILABLE_LOCALES.some((entry) => entry.code === locale)
    )
      return;
    const previousLocale =
      selectedLocale || uiCatalog?.locale || ViktorUiCatalog.DEFAULT_LOCALE;
    try {
      uiCatalog = await ViktorUiCatalog.loadUiCatalog(locale);
      if (!isCurrentContext()) return;
      selectedLocale = locale;
      applyCatalog();
      if (persist)
        await chrome.storage.local.set({
          [ViktorUiCatalog.LOCALE_STORAGE_KEY]: locale,
        });
      if (uiReady) {
        render();
        if (session?.status === "unlock_pending" && unlockDeadline != null) {
          const remaining = Math.max(0, unlockDeadline - Date.now());
          $("viktor-wait").textContent =
            remaining > 0
              ? t("panel.waitSeconds", { seconds: Math.ceil(remaining / 1000) })
              : t("panel.unlockReady");
        }
        $("viktor-settings-status").textContent = t("common.settingsSaved");
        $("viktor-settings-status").hidden = !persist;
      }
    } catch {
      if (!isCurrentContext() || !uiReady) return;
      if (persist) {
        selectedLocale = previousLocale;
        uiCatalog = await ViktorUiCatalog.loadUiCatalog(previousLocale);
        applyCatalog();
        render();
        $("viktor-settings-status").textContent = t(
          "common.settingsSaveFailed",
        );
        $("viktor-settings-status").hidden = false;
      }
    }
  }
  function updateClock() {
    if (!session) return;
    if (!session.endsAt) {
      $("viktor-clock").textContent = "∞";
      return;
    }
    const left = Math.max(0, session.endsAt - Date.now());
    const mins = Math.floor(left / 60000)
      .toString()
      .padStart(2, "0");
    const secs = Math.floor((left % 60000) / 1000)
      .toString()
      .padStart(2, "0");
    $("viktor-clock").textContent = `${mins}:${secs}`;
    if (left <= 0 && !timerFinalizing) {
      timerFinalizing = true;
      send({ type: "VIKTOR_GET_SESSION" })
        .then((result) => {
          if (!isCurrentContext() || !result) return;
          if (!result?.session) {
            setSession(null);
            showNotice(t("notices.taskComplete"));
          } else {
            setSession(result.session);
          }
        })
        .catch(() => {})
        .finally(() => {
          timerFinalizing = false;
        });
    }
  }
  function setPanel(open) {
    if (open) visible = true;
    if (open) {
      void send({ type: "VIKTOR_GET_SESSION" })
        .then((result) => {
          if (!isCurrentContext() || !result) return;
          if (!panelOpen) {
            if (
              result.session?.status !== "unlock_pending" &&
              session?.status === "unlock_pending"
            )
              setSession(result.session || null);
            return;
          }
          setSession(result.session || null);
          if (session?.status === "unlock_pending")
            showUnlockWait(result.unlockRemainingMs || 0);
        })
        .catch(() => {
          if (isCurrentContext()) showNotice(t("errors.stateRefresh"));
        });
    }
    if (!open && panelOpen && session?.status === "unlock_pending") {
      void send({ type: "VIKTOR_CANCEL_UNLOCK" })
        .then((result) => {
          if (!isCurrentContext() || !result?.ok || !session) return;
          setSession({ ...session, status: "locked", unlockRequestedAt: null });
        })
        .catch(() => {
          if (isCurrentContext()) showNotice(t("errors.cancelUnlock"));
        });
    }
    panelOpen = open;
    panel.classList.toggle("is-open", open);
    head.setAttribute("aria-expanded", String(open));
    render();
  }
  function resetUnlockUi() {
    if (unlockTimer) clearInterval(unlockTimer);
    unlockTimer = null;
    unlockReady = false;
    unlockDeadline = null;
    $("viktor-wait").hidden = true;
    $("viktor-unlock").textContent = t("panel.requestUnlock");
    $("viktor-unlock").disabled = false;
  }
  function showUnlockWait(remainingMs) {
    if (
      !session ||
      session.status !== "unlock_pending" ||
      !Number.isFinite(remainingMs)
    )
      return;
    unlockDeadline = Date.now() + remainingMs;
    $("viktor-wait").hidden = false;
    $("viktor-unlock").disabled = true;
    $("viktor-unlock").textContent = t("panel.waiting");
    const tick = () => {
      const seconds = Math.ceil(
        Math.max(0, unlockDeadline - Date.now()) / 1000,
      );
      if (seconds > 0)
        $("viktor-wait").textContent = t("panel.waitSeconds", { seconds });
      else {
        if (unlockTimer) clearInterval(unlockTimer);
        unlockTimer = null;
        void send({ type: "VIKTOR_GET_SESSION" })
          .then((result) => {
            if (!isCurrentContext()) return;
            if (!result) return;
            if (
              result.session?.sessionId !== session?.sessionId ||
              result.session?.status !== "unlock_pending"
            ) {
              setSession(result.session || null);
              return;
            }
            if (!canConfirmUnlock(session, result)) {
              showUnlockWait(result.unlockRemainingMs);
              return;
            }
            unlockReady = true;
            $("viktor-wait").textContent = t("panel.unlockReady");
            $("viktor-unlock").textContent = t("panel.confirmUnlock");
            $("viktor-unlock").disabled = false;
          })
          .catch(() => {
            if (!isCurrentContext()) return;
            unlockReady = false;
            $("viktor-wait").textContent = t("panel.checkUnlock");
            $("viktor-unlock").textContent = t("panel.waiting");
            $("viktor-unlock").disabled = true;
          });
      }
    };
    tick();
    if (!unlockReady) unlockTimer = setInterval(tick, 250);
  }
  head.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const clickedControl = event.target.closest?.(
      "input, select, textarea, a, #viktor-close, #viktor-settings-toggle, #viktor-start, #viktor-unlock",
    );
    if (clickedControl) return;
    dragging = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect: head.getBoundingClientRect(),
    };
    dragMoved = false;
    head.setPointerCapture(event.pointerId);
  });
  head.addEventListener("pointermove", (event) => {
    if (!dragging || dragging.pointerId !== event.pointerId) return;
    const dx = event.clientX - dragging.startX;
    const dy = event.clientY - dragging.startY;
    if (!dragMoved && Math.hypot(dx, dy) < 5) return;
    dragMoved = true;
    const position = toViewportPosition(
      { left: dragging.rect.left + dx, top: dragging.rect.top + dy },
      dragging.rect.width,
      dragging.rect.height,
      innerWidth,
      innerHeight,
    );
    const { left, top, right, bottom } = position;
    lastPosition = { left, top };
    head.style.left = "auto";
    head.style.top = "auto";
    head.style.right = `${right}px`;
    head.style.bottom = `${bottom}px`;
    panel.style.right = `${right + dragging.rect.width + 12}px`;
    panel.style.bottom = `${bottom}px`;
    head.classList.add("is-dragging");
  });
  const finishDrag = (event) => {
    if (!dragging || (event && dragging.pointerId !== event.pointerId)) return;
    if (dragMoved) {
      suppressHeadClick = true;
      schedulePositionSave();
      setTimeout(() => {
        suppressHeadClick = false;
      }, 50);
    }
    dragging = null;
    head.classList.remove("is-dragging");
  };
  head.addEventListener("pointerup", finishDrag);
  head.addEventListener("pointercancel", finishDrag);
  head.addEventListener("click", () => {
    if (suppressHeadClick) return;
    setPanel(!panelOpen);
  });
  head.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    if (panelOpen) setPanel(false);
  });
  window.addEventListener("resize", () => {
    if (resizing) return;
    resizing = true;
    requestAnimationFrame(() => {
      const rect = head.getBoundingClientRect();
      const bounded = toViewportPosition(
        lastPosition,
        rect.width,
        rect.height,
        innerWidth,
        innerHeight,
      );
      lastPosition = { left: bounded.left, top: bounded.top };
      head.style.left = `${bounded.left}px`;
      head.style.top = `${bounded.top}px`;
      head.style.right = "auto";
      head.style.bottom = "auto";
      panel.style.right = `${bounded.right + rect.width + 12}px`;
      panel.style.bottom = `${bounded.bottom}px`;
      resizing = false;
    });
  });
  host.ownerDocument.addEventListener("fullscreenchange", () => {
    if (host.ownerDocument.fullscreenElement) {
      visibleBeforeFullscreen = visible;
      visible = false;
    } else {
      visible = visibleBeforeFullscreen || Boolean(session);
      const rect = head.getBoundingClientRect();
      const bounded = toViewportPosition(
        lastPosition,
        rect.width,
        rect.height,
        innerWidth,
        innerHeight,
      );
      lastPosition = { left: bounded.left, top: bounded.top };
      head.style.left = `${bounded.left}px`;
      head.style.top = `${bounded.top}px`;
      head.style.right = "auto";
      head.style.bottom = "auto";
      panel.style.right = `${bounded.right + rect.width + 12}px`;
      panel.style.bottom = `${bounded.bottom}px`;
    }
    render();
  });
  $("viktor-close").addEventListener("click", () => setPanel(false));
  $("viktor-settings-toggle").addEventListener("click", () => {
    const settings = $("viktor-settings");
    settings.hidden = !settings.hidden;
    $("viktor-power-settings").hidden = settings.hidden;
    $("viktor-settings-toggle").setAttribute(
      "aria-expanded",
      String(!settings.hidden),
    );
  });
  $("viktor-language").addEventListener("change", (event) => {
    void changeLocale(event.target.value);
  });
  $("viktor-keep-awake").addEventListener("change", async (event) => {
    const enabled = event.target.checked;
    keepAwakeEnabled = enabled;
    try {
      await chrome.storage.local.set({ ["viktorKeepAwake"]: enabled });
    } catch {
      // Storage may be unavailable; ignore silently.
    }
  });
  chrome.storage.onChanged.addListener((changes, areaName) => {
    const change = changes[ViktorUiCatalog.LOCALE_STORAGE_KEY];
    if (areaName === "local" && change && change.newValue !== selectedLocale) {
      const locale = ViktorUiCatalog.AVAILABLE_LOCALES.some(
        (entry) => entry.code === change.newValue,
      )
        ? change.newValue
        : ViktorUiCatalog.getLocale();
      void changeLocale(locale, false);
    }
    const keepAwakeChange = changes["viktorKeepAwake"];
    if (
      areaName === "local" &&
      keepAwakeChange &&
      keepAwakeChange.newValue !== keepAwakeEnabled
    ) {
      keepAwakeEnabled = keepAwakeChange.newValue !== false;
      if (uiReady) {
        const checkbox = $("viktor-keep-awake");
        if (checkbox) checkbox.checked = keepAwakeEnabled;
      }
    }
  });
  panel.querySelectorAll('input[name="viktor-mode"]').forEach((r) =>
    r.addEventListener("change", () => {
      $("viktor-duration").hidden =
        panel.querySelector('input[name="viktor-mode"]:checked').value !==
        "timer";
      updateStartButtonState();
    }),
  );
  $("viktor-duration").hidden = true;

  const isTimerDurationValid = (value) => {
    const minutes = Number(value);
    return (
      Number.isInteger(minutes) &&
      Number.isFinite(minutes) &&
      minutes >= 1 &&
      minutes <= 720
    );
  };

  function updateStartButtonState() {
    const isTimer =
      panel.querySelector('input[name="viktor-mode"]:checked').value ===
      "timer";
    const minutesInput = $("viktor-minutes");
    const valid = isTimer ? isTimerDurationValid(minutesInput.value) : true;
    $("viktor-start").disabled = !valid;
  }

  $("viktor-minutes").addEventListener("input", () => {
    updateStartButtonState();
  });

  $("viktor-start").addEventListener("click", async (event) => {
    if (!event.isTrusted) return;
    const mode = panel.querySelector('input[name="viktor-mode"]:checked').value;
    const minutes = Math.min(
      720,
      Math.max(1, Number($("viktor-minutes").value) || 25),
    );
    let result;
    try {
      result = await send({
        type: "VIKTOR_START",
        mode,
        durationMs: minutes * 60000,
        position: getPosition(),
      });
    } catch {
      showNotice(t("errors.startSession"));
      return;
    }
    if (!isCurrentContext()) return;
    if (result?.ok) {
      setSession(result.session);
      setPanel(false);
      if (keepAwakeEnabled !== false) showNotice(t("notices.systemKeptAwake"));
      showNotice(t("notices.activated"));
    } else showNotice(result?.error || t("errors.requestUnlockFailed"));
  });

  $("viktor-unlock").addEventListener("click", async (event) => {
    if (!event.isTrusted) return;
    if (unlockReady) {
      let result;
      try {
        result = await send({ type: "VIKTOR_UNLOCK" });
      } catch {
        showNotice(t("errors.confirmUnlock"));
        return;
      }
      if (!isCurrentContext()) return;
      if (!result?.ok) {
        showNotice(result?.error || t("errors.unlock"));
        const current = await send({ type: "VIKTOR_GET_SESSION" }).catch(
          () => null,
        );
        if (isCurrentContext() && current) {
          setSession(current.session || null);
          if (session?.status === "unlock_pending")
            showUnlockWait(current.unlockRemainingMs);
        }
        return;
      }
      setSession(null);
      $("viktor-unlock").textContent = t("panel.requestUnlock");
      $("viktor-unlock").disabled = false;
      showNotice(t("notices.unlocked"));
      return;
    }
    let result;
    try {
      result = await send({ type: "VIKTOR_REQUEST_UNLOCK" });
    } catch {
      showNotice(t("errors.requestUnlock"));
      return;
    }
    if (!isCurrentContext()) return;
    if (!result?.ok) {
      showNotice(result?.error || t("errors.requestUnlockFailed"));
      return;
    }
    setSession({
      ...session,
      status: "unlock_pending",
      unlockRequestedAt: Date.now() - (10_000 - result.remainingMs),
    });
    showUnlockWait(result.remainingMs);
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (!isCurrentContext()) return;
    if (message.type === "VIKTOR_STATE_CHANGED") {
      if (!message.sessionId || session?.sessionId === message.sessionId) {
        void send({ type: "VIKTOR_GET_SESSION" })
          .then((result) => {
            if (!isCurrentContext() || !result) return;
            setSession(result.session || null);
            if (session?.status === "unlock_pending")
              showUnlockWait(result.unlockRemainingMs);
          })
          .catch(() => {});
      }
    }
    if (message.type === "VIKTOR_TOGGLE") {
      visible = !visible;
      if (!visible) {
        panelOpen = false;
        panel.classList.remove("is-open");
        head.setAttribute("aria-expanded", "false");
      } else {
        const positionKey = `viktorPosition:${location.origin}`;
        void chrome.storage.local
          .get(positionKey)
          .then((data) => {
            if (!isCurrentContext() || !visible) return;
            if (session?.position) applyPosition(session.position);
            else if (data[positionKey]) applyPosition(data[positionKey]);
            else applyPosition({ right: 20, bottom: 20 });
            render();
          })
          .catch(() => {});
      }
      render();
    }
    if (message.type === "VIKTOR_EXIT_ATTEMPT") {
      showNotice(t("notices.exitAttempt"));
      head.classList.add("is-reacting");
      setTimeout(() => head.classList.remove("is-reacting"), 1200);
    }
    if (message.type === "VIKTOR_EXPIRED") {
      session = null;
      render();
      showNotice(t("notices.expired"));
    }
    if (
      message.type === "VIKTOR_UNLOCK_READY" &&
      session?.sessionId === message.sessionId &&
      session.status === "unlock_pending" &&
      panelOpen
    ) {
      void send({ type: "VIKTOR_GET_SESSION" })
        .then((result) => {
          if (!isCurrentContext() || !result) return;
          setSession(result.session || null);
          if (session?.status === "unlock_pending")
            showUnlockWait(result.unlockRemainingMs || 0);
        })
        .catch(() => {});
    }
    if (
      message.type === "VIKTOR_UNLOCKED" &&
      session?.sessionId === message.sessionId
    ) {
      setSession(null);
      showNotice(t("notices.unlocked"));
    }
  });
  window.addEventListener(
    "pagehide",
    () => {
      clearTimeout(savePositionTimer);
      if (dragging) finishDrag();
      if (unlockTimer) clearInterval(unlockTimer);
      unlockTimer = null;
    },
    { once: true },
  );

  // Proteção inicial contra navegação por links e formulários na mesma aba.
  document.addEventListener(
    "click",
    (event) => {
      if (!session) return;
      const link = event.target.closest?.("a[href]");
      if (!link) return;
      if (
        shouldBlockLink({
          currentUrl: location.href,
          href: link.href,
          target: link.getAttribute("target"),
          download: link.hasAttribute("download"),
          button: event.button,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          shiftKey: event.shiftKey,
          altKey: event.altKey,
        })
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showNotice(t("notices.exitAttempt"));
        head.classList.add("is-reacting");
        setTimeout(() => head.classList.remove("is-reacting"), 1200);
      }
    },
    true,
  );
  document.addEventListener(
    "submit",
    (event) => {
      if (!session) return;
      const form = event.target;
      const submitter = event.submitter;
      if (
        shouldBlockForm({
          currentUrl: location.href,
          action: form.action,
          target: form.target,
          submitterAction: submitter?.hasAttribute("formaction")
            ? submitter.formAction
            : null,
          submitterTarget: submitter?.hasAttribute("formtarget")
            ? submitter.formTarget
            : null,
        })
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showNotice(t("notices.formExit"));
      }
    },
    true,
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (
        session &&
        event.altKey &&
        ["ArrowLeft", "ArrowRight"].includes(event.key)
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showNotice(t("notices.shortcutExit"));
      }
    },
    true,
  );
})();
