# Chrome Session Acceptance Checklist (M3)

This checklist covers real Chrome behavior that Node tests with mocked APIs cannot reproduce. Results below were reported by the user; the Chrome version, operating system, and execution date were not provided. Results are recorded as reported and were not independently verified in this environment.

## Setup

1. Run `node --test tests/*.test.js` and confirm that all tests pass.
2. Open `chrome://extensions`, enable **Developer mode**, and select this extension's root folder with **Load unpacked**.
3. Open a regular HTTPS page (for example, a public article). Pin Viktor to the toolbar for convenient access.
4. In `chrome://extensions`, open the extension details and keep **Inspect views: service worker** available.
5. To inspect persisted state, use the service worker DevTools: `Application` → `Storage` → `Extension Storage` (or inspect `chrome.storage.local` in the worker console). Do not edit stored data during a case unless explicitly instructed.

## M3 test cases

| ID    | Procedure                                                                                                                                                            | Expected result                                                                                                                                                                                 | Observed result                                                                                                               |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| M3-01 | Click the Viktor icon, open the panel, and start an indefinite session. Close and reopen the panel.                                                                  | The icon/panel remain locked; closing the panel does not end or pause the session.                                                                                                              | **Passed (user-reported).**                                                                                                   |
| M3-02 | Start a 1-minute timer session and inspect `viktorSessions`.                                                                                                         | There is one record keyed by `sessionId`, with `mode: timer`, the correct `tabId`, an absolute `endsAt`, and a matching alarm.                                                                  | **Passed (user-reported).**                                                                                                   |
| M3-03 | Start an indefinite session in a second tab and switch between the tabs.                                                                                             | The two sessions remain independent; switching tabs changes neither `endsAt` nor either session's locked state.                                                                                 | **Passed (user-reported).**                                                                                                   |
| M3-04 | With an active session, request an unlock, try to confirm immediately, then close the panel. Reopen it and request an unlock again.                                  | Confirmation before ten seconds is rejected; closing the panel cancels the persisted request; the next request starts a new wait.                                                               | **Passed (user-reported), with a later caveat:** the user subsequently observed the “Confirm Unlock” bug documented in M3-11. |
| M3-05 | Request an unlock, close/reopen the panel after a few seconds, and inspect the persisted state.                                                                      | The UI shows only the remaining time derived from the worker timestamp; reopening does not restart the wait.                                                                                    | **Passed (user-reported).**                                                                                                   |
| M3-06 | Request an unlock, then use **Stop** on the service worker in `chrome://extensions` before the wait ends. Reopen the panel and wait for the remaining time.          | The worker restarts, restores `unlockRequestedAt` from storage, and does not allow confirmation before the original deadline.                                                                   | **Passed (user-reported).**                                                                                                   |
| M3-07 | Start a timer session. Stop and restart the service worker before `endsAt`.                                                                                          | The session retains the same `sessionId` and end time; the alarm is recreated if needed.                                                                                                        | **Passed (user-reported).**                                                                                                   |
| M3-08 | Let a timer expire while the tab is idle. Repeat by stopping the worker until after `endsAt`, then trigger an event or open the panel.                               | Expiration is finalized from `endsAt`, even if the alarm is delayed or the worker restarts.                                                                                                     | **Passed (user-reported).**                                                                                                   |
| M3-09 | Reload the page once during an active session and again during a pending unlock.                                                                                     | The UI is restored from persisted session state; neither the timer nor the unlock wait starts over.                                                                                             | **Passed (user-reported).**                                                                                                   |
| M3-10 | Test `chrome://extensions` and a regular HTTP/HTTPS page.                                                                                                            | The regular page supports the extension; the restricted page causes neither an unhandled error nor a misleading protection message.                                                             | **Passed (user-reported).**                                                                                                   |
| M3-11 | Reload the page or invalidate the extension context during/before an unlock wait. Inspect the panel and console; try to confirm only if the request remains pending. | The UI re-reads persisted session state, never offers confirmation unless the session is still `unlock_pending` and the wait has elapsed, and does not remain stuck after context invalidation. | Passed (user-reported).                                                                                                       |

## M2 acceptance tests (not yet run in Chrome)

Keep this checklist separate from the M3 scenarios above; it validates the M2 UI work.

| ID    | Procedure                                                                                | Expected result                                                                                                            | Observed result             |
| ----- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| M2-01 | Drag the mascot with mouse/touch, then click it; test viewport edges and resize. | Drag remains clamped and does not toggle the panel; a click opens/closes it and the panel stays adjacent. | **Not run.** |
| M2-02 | Move the mascot, start a session, reload during the session, and compare positions. | Starting/refreshing a lock preserves the chosen position; session position restores from worker state. | **Not run.** |
| M2-03 | On a fresh page injection click the toolbar icon twice; repeat with a session active. | Viktor starts hidden; icon toggles visibility only in that tab; hiding never ends or pauses the session. | **Not run.** |
| M2-04 | Enter and exit native page/player fullscreen (for example, a video player). | Mascot and panel hide in fullscreen and restore prior visibility afterward; session and position remain unchanged. F11/browser fullscreen is out of scope. | **Not run.** |
| M2-05 | Operate mascot/panel with keyboard only and inspect screen-reader state and reduced motion. | Accessible names, visible focus, expanded state, and reduced-motion preference remain correct. | **Not run.** |

## Reported execution record

- Automated tests: the original user-reported run had 13 passed, 0 failed. Current automated verification after the regression coverage was added is tracked in the implementation summary; it does not establish browser behavior.
- Manual cases M3-01 through M3-10 were reported as passed.
- M3-11: the unlock/context-invalidation regression was reported after the initial run and is pending manual rerun with the current fix.
- M2-01 through M2-05: new changes require real-Chrome validation; not run.
- Results are recorded from the user's report. No execution date, Chrome version, operating system, screenshots, or browser logs were provided.

## Evidence and limitations

- Record service worker and page console errors for each case.
- Mark unrun cases **Not run**, never as passed.
- These tests do not prove protection against all navigation/tab-close scenarios and do not complete milestone 5's idempotent recovery work.
- Alarms can be delayed. The acceptance criterion is state derived from persisted timestamps, not exact-to-the-second alarm delivery.