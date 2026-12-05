# Chrome Acceptance Checklist (M2–M6)

This checklist covers real Chrome behavior that Node tests with mocked APIs cannot reproduce. Results below were reported by the user; the Chrome version, operating system, and execution date were not provided. Results are recorded as reported and were not independently verified in this environment.

## Setup

1. Run `npm test` and confirm that all tests pass.
2. Run `npm run build` and confirm that the package is generated in `dist/`.
3. Open `chrome://extensions`, enable **Developer mode**, and select the generated `dist/` folder with **Load unpacked**.
4. Open a regular HTTPS page (for example, a public article). Pin Viktor to the toolbar for convenient access.
5. In `chrome://extensions`, open the extension details and keep **Inspect views: service worker** available.
6. To inspect persisted state, use the service worker DevTools: `Application` → `Storage` → `Extension Storage` (or inspect `chrome.storage.local` in the worker console). Do not edit stored data during a case unless explicitly instructed.

## Toolbar icon assets (not run)

| ID      | Procedure                                                                                                                                                          | Expected result                                                                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ICON-01 | On a supported page with no active session, inspect the pinned toolbar icon. Start a session, switch to another unprotected tab and back, then unlock the session. | The ready icon appears without a session; the locked icon appears for the protected tab; switching tabs shows each tab's own state; unlocking restores the ready icon. |

## Visual identity acceptance (not run)

| ID        | Procedure                                                                                                                                      | Expected result                                                                                                                                                                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VISUAL-01 | Open the floating Viktor interface in ready and locked states. Inspect the mascot, panel, settings, mode choices, buttons, inputs, and notice. | The mascot uses the approved square SVG, white in ready state and red in locked state. All surfaces and controls have square corners, dark backgrounds, high-contrast light text, and Roboto Mono (or its monospace fallback); the panel remains compact and adjacent to the mascot. |
| VISUAL-02 | Navigate the mascot and panel controls using only the keyboard; inspect at normal and 200% zoom.                                               | Focus remains clearly visible; settings and close buttons have accessible names; decorative geometric icons add no redundant announcement; controls remain usable without clipping or overlap.                                                                                       |
| VISUAL-03 | Enable `prefers-reduced-motion` and trigger panel open and a supported exit-attempt reaction.                                                  | Motion is disabled or reduced; state remains understandable through text and shape, not color alone.                                                                                                                                                                                 |

## Localization acceptance (not run)

| ID       | Procedure                                                                                        | Expected result                                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I18N-00  | Open the panel, use the gear by keyboard, and change the language selector.                      | The gear is at the top-right of the header, has an accessible name, settings expose native language names, and all UI text changes immediately without a reload. |
| I18N-00a | Reload the page, then change locale from another open page in the same profile.                  | Selection persists in `chrome.storage.local` and other open Viktor instances update without reload.                                                              |
| I18N-00b | Start a focus session and change the locale.                                                     | Session, timer, unlock wait, panel visibility and mascot position remain unchanged.                                                                              |
| I18N-00c | Remove or set an unsupported value for `viktorUiLocale` in extension local storage, then reload. | UI falls back to the supported Chrome UI locale or English (`en-US`) and initializes normally.                                                                   |

| ID      | Procedure                                                                                                                  | Expected result                                                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| I18N-01 | Clear `viktorUiLocale`, set Chrome UI language to Portuguese (Brazil), reload the unpacked extension and a supported page. | Manifest metadata follows the Chrome default locale; panel, notices, errors, accessibility names and action title use Brazilian Portuguese. |
| I18N-02 | Clear `viktorUiLocale` and repeat with Chrome UI language set to English (United States).                                  | UI appears in English; no blank text, unresolved key, mixed-language template, or console error.                                            |
| I18N-03 | Stop/restart the service worker in both locales and exercise unsupported page, unlock wait, and recovery failure paths.    | Worker messages/action title remain localized after worker restart.                                                                         |

## M3 test cases (user-reported: all passed)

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

## M2 acceptance tests (user-reported: all passed)

These cases cover the M2 UI. Keep their results distinct from the session-engine (M3) and recovery (M5) cases.

| ID    | Procedure                                                                                             | Expected result                                                                                                                                       | Observed result             |
| ----- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| M2-01 | Drag the mascot with mouse/touch, then click it; test viewport edges and resize.                      | Drag remains clamped and does not toggle the panel; a click opens/closes it and the panel stays adjacent.                                             | **Passed (user-reported).** |
| M2-02 | Move the mascot, start a session, reload during the session, and compare positions.                   | Starting/refreshing a lock preserves the chosen position; session position and visibility restore from worker state.                                  | **Passed (user-reported).** |
| M2-03 | On a fresh page injection click the toolbar icon twice; repeat with a session active.                 | Viktor starts hidden; icon toggles visibility only in that tab; hiding never ends or pauses the session.                                              | **Passed (user-reported).** |
| M2-04 | Enter/exit native player fullscreen and browser fullscreen with F11; compare position and visibility. | Native player fullscreen hides Viktor temporarily and restores prior visibility/position; F11 and viewport resizes must not shift the saved position. | **Passed (user-reported).** |
| M2-05 | Operate mascot/panel with keyboard only and inspect screen-reader state and reduced motion.           | Accessible names, visible focus, expanded state, and reduced-motion preference remain correct.                                                        | **Passed (user-reported).** |

## M5 acceptance tests (user-reported: all passed after the recovery fix)

| ID    | Procedure                                                                                 | Expected result                                                                                       | Observed result             |
| ----- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------- |
| M5-01 | Start a session, close its protected tab, and inspect the replacement and stored session. | The replacement uses the protected URL and existing session ID/timer is reassociated to its new tab.  | **Passed (user-reported).** |
| M5-02 | Repeat tab closure quickly and inspect open tabs.                                         | One session does not produce duplicate recovery tabs.                                                 | **Passed (user-reported).** |
| M5-03 | Stop the worker during recovery creation, then restart it.                                | Startup reconciliation finds an existing replacement or resumes recovery without losing session data. | **Passed (user-reported).** |
| M5-04 | Make tab creation fail and inspect the extension toolbar.                                 | The session remains persisted as `recovery_failed` and the toolbar reports the failure.               | **Passed (user-reported).** |
| M5-05 | Relaunch Chrome while a session was active.                                               | Eligible sessions are reconciled on startup; record any Chrome lifecycle limitation.                  | **Passed (user-reported).** |

## M4 navigation protection (Chrome validation pending)

| ID    | Procedure                                                                                    | Expected result                                                                                                            | Observed result             |
| ----- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| M4-01 | In an active session click an ordinary same-tab link to another page.                        | Navigation is intercepted; a brief Viktor notice appears; session remains attached to the protected document.              | **Passed (user-reported).** |
| M4-02 | Follow `#fragment` links and use same-document controls on a SPA.                            | Fragment-only and in-page actions remain usable; ordinary app interactions do not trigger a false exit warning.            | **Passed (user-reported).** |
| M4-03 | Submit forms with same-document, external same-tab, `_blank`, and submit-button overrides.   | Only supported top-level submissions leaving the protected document are intercepted; same-document/new-context flows work. | **Not run.**                |
| M4-04 | Click links with Ctrl/Cmd, Shift, middle button, `target=_blank`, `download`, and `mailto:`. | Browser-modified/new-context clicks, downloads, and external protocols are not blocked by the content-level guard.         | **Not run.**                |
| M4-05 | Test SPA `pushState`, redirects, script-driven navigation, authentication, and reload.       | Record each observed/reverted/unsupported path; no universal blocking claim and no repeated disruptive notification.       | **Not run.**                |
| M4-06 | Use page typing, selection, scrolling, media/site controls, and legitimate in-page forms.    | Normal interaction with the protected site remains available.                                                              | **Not run.**                |
| M4-07 | In two protected tabs, trigger navigation in one while monitoring the other.                 | Only the session associated with the initiating tab is affected.                                                           | **Not run.**                |
| M4-08 | From a protected tab, use a script-driven same-document hash/SPA route change.               | Record if Chrome reports it to `webNavigation`; no false claim that observation means pre-navigation cancellation.         | **Not run.**                |

## M6 release validation (Chrome validation pending)

| ID    | Procedure                                                                                     | Expected result                                                                                         | Observed result |
| ----- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------- |
| M6-01 | Install unpacked from a clean extension state and exercise supported HTTP/HTTPS sites.        | Manifest loads without errors; required scripts/resources load; no uncaught worker/page console errors. | **Not run.**    |
| M6-02 | Test static article, multipage site, SPA, form, media, download, auth, and PDF/document.      | Record support/limitations for each category; no broad network blocking or broken unrelated resources.  | **Not run.**    |
| M6-03 | Review granted permissions and test host access/injection behavior.                           | Each permission has an implemented use and documented reason; host access behavior is understood.       | **Not run.**    |
| M6-04 | Run all M2–M5 cases after final code changes and inspect worker/page consoles.                | Previously user-reported passes remain passing; all newly applicable cases have explicit outcomes.      | **Not run.**    |
| M6-05 | Validate unpacked installation and referenced icons/scripts/styles on a clean Chrome profile. | Extension installs and runs without manifest/resource errors; document any console warnings/errors.     | **Not run.**    |
| M6-06 | Review README permission descriptions against the manifest and actual API usage.              | Permission rationale and remaining broad host access are documented accurately.                         | **Not run.**    |

## Reported execution record

- Automated tests: 26/26 tests across `tests/*.test.js` passed after the recovery regressions; mocked APIs do not establish browser behavior.
- Manual cases M2-01 through M2-05, M3-01 through M3-11, and M5-01 through M5-05 were confirmed by the user as passed in Chrome after the latest fixes.
- Older failure notes for M2-02/M2-04 and M5-05 are historical and superseded by the user's later confirmation; they are not current pending defects.
- M4-01 through M4-06 and M6-01 through M6-04 are newly documented and remain not run in Chrome.
- Results are recorded from the user's report. No execution date, Chrome version, operating system, screenshots, or browser logs were provided.

## Evidence and limitations

- Record service worker and page console errors for each case.
- Mark unrun cases **Not run**, never as passed. The M2/M3/M5 passes above are user-reported, not independently reproduced here.
- These tests do not prove protection against all navigation/tab-close scenarios; Chrome-specific recovery must be validated separately.
- Alarms can be delayed. The acceptance criterion is state derived from persisted timestamps, not exact-to-the-second alarm delivery.
