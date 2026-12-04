(() => {
  function canConfirmUnlock(session, response) {
    return Boolean(
      session &&
      response?.session?.sessionId === session.sessionId &&
      response.session.status === "unlock_pending" &&
      Number.isFinite(response.unlockRemainingMs) &&
      response.unlockRemainingMs <= 0,
    );
  }

  globalThis.ViktorUnlockState = { canConfirmUnlock };
})();
