# Implementation Plan

## Overview

Close milestone 3 by reproducing and validating the unlock UI regression after Chrome extension context invalidation, then verify the completed M2 implementation in real Chrome.

Viktor is a Manifest V3 Chrome extension written in plain JavaScript with no dependency manifest or build step. The PRD in `docs/PRD.md` is the product source of truth. The repository already contains session persistence keyed by `sessionId`, a Node test harness for the service worker, and a Chrome acceptance checklist. Recent implementation changes added UI resynchronization from persisted state, state-change messages from the worker, and protection against stale asynchronous callbacks.

The reported failure was `Uncaught (in promise) Error: Extension context invalidated` at `content/floating.js:35`, followed by a phantom “Confirm Unlock” button and an indefinite wait message despite no unlock request. Automated tests currently pass, but this scenario has not yet been manually re-run in Chrome after the fix. Keep M3-11 explicitly pending until the user verifies it in Chrome; do not present the test harness as evidence of actual browser behavior.

M2 code is now implemented but still requires browser validation: draggable mascot, clamped viewport position, per-origin persistence while idle, session-backed persistence while locked, accessible dialog/button states, keyboard focus, and reduced motion. Keep M3-11 pending until the Chrome regression test is rerun. Do not expand this scope into M5 tab-recovery guarantees.

## Types

No session model schema changes were required; position updates use the existing session `position` field. Preserve these state contracts:

```text
Session {
  sessionId: string
  tabId: number | null
  mode: 'indefinite' | 'timer'
  status: 'locked' | 'unlock_pending' | 'recovery_pending' | 'recovery_failed'
  startedAt: number
  endsAt: number | null
  unlockRequestedAt: number | null
  position: { right: number, bottom: number }
}
```

- `locked` means there is no pending unlock request; show “Request unlock”.
- `unlock_pending` requires a finite `unlockRequestedAt`; derive waiting time from the persisted timestamp.
- Enable confirmation only after the worker confirms the same `sessionId` remains `unlock_pending` and `unlockRemainingMs === 0`.
- A missing response, invalidated context, stale message, or failed request must not enable confirmation or present an unverified state as authoritative.
- `VIKTOR_UNLOCK_READY` is a signal to refresh state, not authority to unlock by itself.

## Files

### M3 files reviewed or modified

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\content\floating.js`
  - Review `send`, `isCurrentContext`, `setSession`, `setPanel`, `showUnlockWait`, and runtime message handling.
  - Verify behavior during `pagehide`, page reload, extension reload, and late responses.
  - Prevent asynchronous failures from leaving an active countdown or false confirmation state.

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\background\service-worker.js`
  - Review `VIKTOR_GET_SESSION`, `VIKTOR_REQUEST_UNLOCK`, `VIKTOR_CANCEL_UNLOCK`, `VIKTOR_UNLOCK`, alarm handling, and `notifySessionChanged`.
  - Ensure readiness/state messages only reflect persisted session state and absolute deadlines.

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\service-worker.test.js`
  - Add regression coverage only for gaps found in message contracts, unlock timing, or stale notifications.

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\chrome-acceptance.md`
  - Keep this acceptance checklist in English.
  - Update M3-11 after the manual rerun, recording outcome and limitations.
  - Do not mark the regression fixed before the Chrome scenario passes.

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\implementation_plan.md`
  - This document replaces the stale M3 plan with the current state and remaining work.

### M2 files implemented (manual Chrome validation pending)

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\content\floating.js`
  - Add drag interactions for the floating mascot.
  - Restore persisted position and keep its state accessible.

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\content\floating.css`
  - Add drag affordances, visible keyboard focus, accessible visual states, and reduced-motion behavior as needed.

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\background\service-worker.js`
  - Persist position through the existing message/storage architecture only if M2 implementation confirms this is the right boundary.

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\`
  - Add suitable automated coverage and Chrome acceptance cases for position and accessible interactions.

## Functions

### M3 unlock lifecycle

- `send(message)` — `content/floating.js`: safely handle rejected messaging and extension-context invalidation without leaving optimistic UI state.
- `isCurrentContext()` — `content/floating.js`: guard asynchronous callbacks from stale/detached content-script contexts.
- `setSession(value)` — `content/floating.js`: synchronize session, panel controls, and unlock presentation.
- `setPanel(open)` — `content/floating.js`: fetch authoritative state on open and persist cancellation on close.
- `showUnlockWait(remainingMs)` — `content/floating.js`: derive the display deadline and confirm readiness against the worker instead of trusting a local countdown.
- Runtime handlers for `VIKTOR_STATE_CHANGED` and `VIKTOR_UNLOCK_READY` — `content/floating.js`: validate session identity and refresh state before changing UI.
- `notifySessionChanged(session)` — `background/service-worker.js`: send state-change notifications as refresh hints, not as session authority.

### M2 interaction

- Pointer handlers — `content/floating.js`: support dragging without swallowing ordinary panel/head actions and constrain the mascot to the viewport.
- Position update helper — `content/floating.js` and, if appropriate, `background/service-worker.js`: persist and restore position using existing session storage/message conventions.
- `render()` — `content/floating.js`: keep accessible names and state text synchronized with visual state.

## Classes

No classes are used or planned. Keep plain JavaScript functions and objects consistent with the current project.

## Dependencies

No new dependencies are planned. Use the existing Node.js built-in test facilities and manual Chrome validation for browser-only lifecycle behavior.

## Testing

### M3 automated

1. Run `node --test tests/*.test.js` and `node --check` on every changed JavaScript file.
2. Preserve tests for unlock request/cancel/confirm timing, worker restart, alarms, and persisted state.
3. If investigation finds a deterministic edge case in message handling, add a regression test before changing production behavior.
4. Run `git diff --check`.

### M3 manual in Chrome

1. Reload the unpacked extension in `chrome://extensions`; open a regular HTTPS page and keep its console available.
2. With no session, verify the panel shows no “Confirm Unlock” action.
3. Start a session, reload the page, and confirm the same session is restored.
4. Request unlock; confirm the displayed wait reflects the persisted timestamp.
5. Close/reopen the panel and stop/restart the service worker during the wait; verify neither action restarts the original deadline.
6. Cancel an unlock, reload the page, and verify there is no pending unlock or phantom confirmation.
7. Reproduce the reported context invalidation scenario. Record the exact steps, Chrome version, console error, and whether reloading the extension/page restores a truthful UI.
8. Mark M3-11 passed only if no phantom confirmation, stuck wait, or unhandled error occurs on repetition.

### M2 after M3

- Exercise drag behavior, viewport boundaries, and persisted position across reloads.
- Verify keyboard focus, accessible names, announced state changes, and reduced-motion behavior.
- Re-run the complete Node suite, Chrome checklist, manifest file checks, and `git diff --check`.

## Current implementation status (2026-11-30)

- Added `shared/unlock-state.js`, a fail-closed predicate for enabling unlock confirmation; wired it into the content script and added four regression tests for absent, stale, pending, invalid, and ready states.
- M2 implementation is present in the floating mascot: pointer dragging, viewport clamping, persisted idle position per origin, session position persistence through `VIKTOR_UPDATE_POSITION`, accessible dialog/button attributes, visible keyboard focus, and reduced-motion handling.
- Service worker validates position updates; an automated regression test covers accepted and invalid coordinates.
- Node suite: 19 tests passed on 2026-11-30. JavaScript syntax checks, manifest JSON/resource checks, and `git diff --check` passed; visual/browser checks remain pending.
- **M3-11 remains pending**: no independent real-Chrome rerun/evidence is available in this environment. M2 browser acceptance tests are also pending; do not mark either milestone manually verified.

## Remaining validation order

1. Reload the unpacked extension and run M3-11 with the page and worker consoles open; record actual browser version, date, and outcome.
2. Run M2-01 through M2-03 in Chrome, including reload persistence, active-session persistence, touch/keyboard interaction, viewport bounds, and reduced-motion accessibility.
3. Update acceptance outcomes only from observed results; keep unresolved cases explicitly pending.
4. Review the complete diff, create a local Conventional Commit, and do not push unless requested.