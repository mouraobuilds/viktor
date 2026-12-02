# Chrome Acceptance Checklist (M2, M3, M5)

This checklist covers real Chrome behavior that Node tests with mocked APIs cannot reproduce. Results below were reported by the user; the Chrome version, operating system, and execution date were not provided. Results are recorded as reported and were not independently verified in this environment.

## Setup

1. Run `node --test tests/*.test.js` and confirm that all tests pass.
2. Open `chrome://extensions`, enable **Developer mode**, and select this extension's root folder with **Load unpacked**.
3. Open a regular HTTPS page (for example, a public article). Pin Viktor to the toolbar for convenient access.
4. In `chrome://extensions`, open the extension details and keep **Inspect views: service worker** available.
5. To inspect persisted state, use the service worker DevTools: `Application` → `Storage` → `Extension Storage` (or inspect `chrome.storage.local` in the worker console). Do not edit stored data during a case unless explicitly instructed.

## M3 test cases

| ID    | Procedure                                                                                                                                                            | Expected result                                                                                                                                                                                 | Observed result             |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| M3-01 | Click the Viktor icon, open the panel, and start an indefinite session. Close and reopen the panel.                                                                  | The icon/panel remain locked; closing the panel does not end or pause the session.                                                                                                              | **Passed (user-reported).** |
| M3-02 | Start a 1-minute timer session and inspect `viktorSessions`.                                                                                                         | There is one record keyed by `sessionId`, with `mode: timer`, the correct `tabId`, an absolute `endsAt`, and a matching alarm.                                                                  | **Passed (user-reported).** |
| M3-03 | Start an indefinite session in a second tab and switch between the tabs.                                                                                             | The two sessions remain independent; switching tabs changes neither `endsAt` nor either session's locked state.                                                                                 | **Passed (user-reported).** |
| M3-04 | With an active session, request an unlock, try to confirm immediately, then close the panel. Reopen it and request an unlock again.                                  | Confirmation before ten seconds is rejected; closing the panel cancels the persisted request; the next request starts a new wait.                                                               | **Passed (user-reported).** |
| M3-05 | Request an unlock, close/reopen the panel after a few seconds, and inspect the persisted state.                                                                      | The UI shows only the remaining time derived from the worker timestamp; reopening does not restart the wait.                                                                                    | **Passed (user-reported).** |
| M3-06 | Request an unlock, then use **Stop** on the service worker in `chrome://extensions` before the wait ends. Reopen the panel and wait for the remaining time.          | The worker restarts, restores `unlockRequestedAt` from storage, and does not allow confirmation before the original deadline.                                                                   | **Passed (user-reported).** |
| M3-07 | Start a timer session. Stop and restart the service worker before `endsAt`.                                                                                          | The session retains the same `sessionId` and end time; the alarm is recreated if needed.                                                                                                        | **Passed (user-reported).** |
| M3-08 | Let a timer expire while the tab is idle. Repeat by stopping the worker until after `endsAt`, then trigger an event or open the panel.                               | Expiration is finalized from `endsAt`, even if the alarm is delayed or the worker restarts.                                                                                                     | **Passed (user-reported).** |
| M3-09 | Reload the page once during an active session and again during a pending unlock.                                                                                     | The UI is restored from persisted session state; neither the timer nor the unlock wait starts over.                                                                                             | **Passed (user-reported).** |
| M3-10 | Test `chrome://extensions` and a regular HTTP/HTTPS page.                                                                                                            | The regular page supports the extension; the restricted page causes neither an unhandled error nor a misleading protection message.                                                             | **Passed (user-reported).** |
| M3-11 | Reload the page or invalidate the extension context during/before an unlock wait. Inspect the panel and console; try to confirm only if the request remains pending. | The UI re-reads persisted session state, never offers confirmation unless the session is still `unlock_pending` and the wait has elapsed, and does not remain stuck after context invalidation. | **Passed (user-reported).** |

## M2 acceptance tests (not yet run in Chrome)

These cases cover the M2 UI. Keep their results distinct from the session-engine (M3) and recovery (M5) cases.

| ID    | Procedure                                                                                             | Expected result                                                                                                                                       | Observed result             |
| ----- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| M2-01 | Drag the mascot with mouse/touch, then click it; test viewport edges and resize.                      | Drag remains clamped and does not toggle the panel; a click opens/closes it and the panel stays adjacent.                                             | **Passed (user-reported).** |
| M2-02 | Move the mascot, start a session, reload during the session, and compare positions.                   | Starting/refreshing a lock preserves the chosen position; session position and visibility restore from worker state.                                  | **Passed (user-reported).** |
| M2-03 | On a fresh page injection click the toolbar icon twice; repeat with a session active.                 | Viktor starts hidden; icon toggles visibility only in that tab; hiding never ends or pauses the session.                                              | **Passed (user-reported).** |
| M2-04 | Enter/exit native player fullscreen and browser fullscreen with F11; compare position and visibility. | Native player fullscreen hides Viktor temporarily and restores prior visibility/position; F11 and viewport resizes must not shift the saved position. | **Passed (user-reported).** |
| M2-05 | Operate mascot/panel with keyboard only and inspect screen-reader state and reduced motion.           | Accessible names, visible focus, expanded state, and reduced-motion preference remain correct.                                                        | **Passed (user-reported).** |

## M5 acceptance tests (pending Chrome run)

| ID    | Procedure                                                                                 | Expected result                                                                                       | Observed result             |
| ----- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------- |
| M5-01 | Start a session, close its protected tab, and inspect the replacement and stored session. | The replacement uses the protected URL and existing session ID/timer is reassociated to its new tab.  | **Passed (user-reported).** |
| M5-02 | Repeat tab closure quickly and inspect open tabs.                                         | One session does not produce duplicate recovery tabs.                                                 | **Passed (user-reported).** |
| M5-03 | Stop the worker during recovery creation, then restart it.                                | Startup reconciliation finds an existing replacement or resumes recovery without losing session data. | **Passed (user-reported).** |
| M5-04 | Make tab creation fail and inspect the extension toolbar.                                 | The session remains persisted as `recovery_failed` and the toolbar reports the failure.               | **Not run:** user could not reproduce the failure condition. |
| M5-05 | Relaunch Chrome while a session was active.                                               | Eligible sessions are reconciled on startup; record any Chrome lifecycle limitation.                  | **Falhou antes da correção (relato do usuário):** sessão não retomou; o registro antigo permaneceu e uma nova sessão foi adicionada separadamente. **Pendente de reteste após a correção.** |

## Reported execution record

- Automated tests: 26/26 tests across `tests/*.test.js` passed after the recovery regressions; mocked APIs do not establish browser behavior.
- Manual cases M3-01 through M3-10 were reported as passed.
- M3-11: the unlock/context-invalidation regression was reported after the initial run and is pending manual rerun with the current fix.
- M2-01, M2-03, and M2-05: passed as user-reported; not independently verified.
- M2-02 and M2-04: the table records a user-reported pass, but earlier notes in the project recorded defects for these scenarios. Treat the conflicting reports as unresolved until a fresh Chrome retest; no independent verification was performed.
- M5-01 through M5-03: passed as user-reported; not independently verified.
- M5-04: not run; the failure condition could not be reproduced.
- M5-05: previous failure is retained as historical user-reported evidence; current startup reconciliation requires a new real-Chrome run.
- Results are recorded from the user's report. No execution date, Chrome version, operating system, screenshots, or browser logs were provided.

## Evidence and limitations

- Record service worker and page console errors for each case.
- Mark unrun cases **Not run**, never as passed.
- These tests do not prove protection against all navigation/tab-close scenarios; Chrome-specific recovery must be validated separately.
- Alarms can be delayed. The acceptance criterion is state derived from persisted timestamps, not exact-to-the-second alarm delivery.