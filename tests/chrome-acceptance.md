# Chrome Acceptance Checklist

Use this checklist to validate behavior in real Chrome that Node.js tests with mocked Chrome APIs cannot reproduce. Every item starts unchecked and must be exercised again after relevant code changes. Record the Chrome version, operating system, date, outcome, and any useful console errors or limitations when running the checklist. Do not treat mocked automated tests as evidence of browser acceptance.

## Setup and installation

- [ ] Run `npm test` and confirm the automated tests pass.
- [ ] Run `npm run build` and confirm the extension package is generated in `dist/`.
- [ ] Open `chrome://extensions`, enable **Developer mode**, and load the generated `dist/` directory as an unpacked extension.
- [ ] Confirm the extension loads without manifest or missing-resource errors; inspect the service worker and page consoles for uncaught errors.
- [ ] Open a regular HTTP and HTTPS page and confirm Viktor initializes. Check a restricted page such as `chrome://extensions` and confirm it does not show a misleading protection message or cause an unhandled error.
- [ ] Review granted permissions and host access against the extension's implemented behavior; note any permission whose purpose is unclear.

## Interface, positioning, and accessibility

- [ ] On a supported page, verify the toolbar icon is ready without a session and locked for a protected tab; switch between tabs with different session states and verify the icon follows the active tab.
- [ ] Use the toolbar action to show and hide Viktor in a tab. Verify a fresh page starts hidden, toggling affects only that tab, and hiding Viktor does not end or pause a session.
- [ ] Open and close the panel from the mascot. Verify the panel stays adjacent and the mascot's expanded state reflects whether the panel is open.
- [ ] Drag the mascot with mouse and touch, then click it. Verify dragging does not toggle the panel, clicking does, and the mascot stays within viewport bounds after dragging or resizing the window.
- [ ] Move the mascot, start a session, and reload the page. Verify the position is restored and remains stable through session state changes.
- [ ] Enter and exit native media fullscreen and browser fullscreen with F11. Verify Viktor hides during fullscreen and returns with its prior visibility and position afterward.
- [ ] Use the mascot and panel with a keyboard and screen reader. Verify controls have useful accessible names and state, focus is visible, and Escape closes the open panel.
- [ ] Inspect the UI at normal and 200% zoom. Verify controls remain usable without clipping or overlap, and the panel remains legible.
- [ ] Enable `prefers-reduced-motion` and trigger panel and exit-attempt feedback. Verify motion is reduced or disabled and state is not conveyed by color alone.
- [ ] Inspect the mascot, panel, settings, mode choices, inputs, buttons, and notices. Verify approved square mascot artwork, square-cornered dark surfaces, high-contrast text, monospace typography, and a compact layout.

## Sessions, timers, and unlocking

- [ ] On a supported page, invoke `.click()` and dispatch a synthetic click event on Viktor's Start and Unlock controls from the page console. Verify neither action starts a session, requests an unlock, nor confirms one; then verify real mouse and keyboard interactions still work.
- [ ] Start an indefinite session, close and reopen the panel, and verify the session remains locked and is neither ended nor paused by closing the panel.
- [ ] Start a one-minute timer session and inspect `viktorSessions` in extension storage. Verify its record has a session ID, timer mode, correct tab ID, absolute end time, and matching Chrome alarm.
- [ ] Start separate sessions in two tabs and switch between them. Verify their session state, timer deadlines, and toolbar icons remain independent.
- [ ] Start a timer and stop/restart the service worker before its deadline. Verify the same session and deadline remain, with its alarm restored if needed.
- [ ] Allow a timer to expire while its tab is idle. Repeat with the worker stopped until after the deadline, then trigger an event or open the panel. Verify expiration follows the persisted deadline even when alarm delivery is delayed or the worker restarts.
- [ ] Request an unlock, attempt to confirm before ten seconds, and verify early confirmation is rejected. Close the panel during the wait and verify the request is canceled; request again and verify a new wait begins.
- [ ] Request an unlock and close/reopen the panel during the wait. Verify only the remaining time is shown and reopening does not restart the wait.
- [ ] Request an unlock, stop the service worker before the wait ends, then reopen the panel after it restarts. Verify the original request and deadline are restored and early confirmation remains unavailable.
- [ ] Reload the page during an active session and during a pending unlock. Verify session and wait state are restored without restarting the timer or unlock delay.
- [ ] Change locale during an active session and during a pending unlock. Verify session state, timer, wait deadline, panel visibility, and mascot position do not change.
- [ ] After the unlock delay, confirm the unlock. Verify the session ends, the ready state is restored, and confirmation is unavailable if the session expired or ceased to be pending.
- [ ] Reload the page or invalidate the extension context during an unlock wait. Verify the UI refreshes from persisted state, does not remain stuck, and only offers confirmation when the request is still pending and eligible.
- [ ] During an active session with the "Keep computer awake" option enabled (default), verify the computer does not suspend due to inactivity. After the session ends (unlock, expiry, or cancellation), verify the keep-alive request is released. Disable the option in Settings, start a new session, and verify no keep-alive request is made.

## Localization and settings

- [ ] Open settings using the keyboard-accessible settings control. Verify the control has an accessible name and the language selector uses native language names.
- [ ] Change language and verify all interface text updates immediately without reloading.
- [ ] Reload the page and change locale from another open page in the same profile. Verify the selection persists in `chrome.storage.local` and other open Viktor instances update without reloading.
- [ ] Remove `viktorUiLocale` or set it to an unsupported value, then reload. Verify the UI falls back to the supported Chrome UI locale or English (`en-US`) and initializes normally.
- [ ] With no saved preference, set Chrome's UI language to Portuguese (Brazil), reload the extension and a supported page. Verify manifest metadata and interface text use Brazilian Portuguese, including notices, errors, accessibility names, and action title.
- [ ] With no saved preference, repeat using English (United States). Verify English text appears with no blank strings, unresolved keys, mixed-language templates, or console errors.
- [ ] In both locales, stop/restart the service worker and exercise an unsupported page, unlock wait, and recovery failure. Verify worker messages and toolbar action title remain localized.

## Navigation protection and normal site use

- [ ] During an active session, click an ordinary same-tab link to another page. Verify navigation is intercepted when supported, a brief Viktor notice appears, and the session remains associated with the protected document.
- [ ] Follow fragment-only links and use same-document controls on a single-page application. Verify normal in-page navigation works without a false exit warning.
- [ ] Submit forms with same-document actions, external same-tab actions, `_blank` targets, and submit-button `formaction`/`formtarget` overrides. Verify only supported top-level submissions leaving the protected document are intercepted.
- [ ] Click links using Ctrl/Cmd, Shift, and the middle mouse button; test `target="_blank"`, `download`, and `mailto:` links. Verify new-context flows, downloads, and external protocols are not incorrectly blocked.
- [ ] Exercise SPA `pushState`, redirects, script-driven navigation, authentication flows, and reload. Record which paths are intercepted, observed and reverted, or unsupported; verify there are no repeated disruptive notices.
- [ ] During a session, use normal typing, text selection, scrolling, media/site controls, and legitimate in-page forms. Verify ordinary interaction with the protected site remains available.
- [ ] With two protected tabs open, trigger navigation in one and monitor both. Verify only the session associated with the initiating tab is affected.
- [ ] Trigger script-driven same-document hash and SPA route changes. Record whether Chrome reports them through `webNavigation`; do not interpret observation as proof that navigation was canceled.
- [ ] During a session, use browser back/forward keyboard shortcuts (Alt+Left/Right). Verify the extension's shortcut feedback appears and document any navigation behavior that escapes protection.

## Recovery and restart behavior

- [ ] Start a session, close its protected tab, and inspect the replacement tab and stored session. Verify the replacement uses the protected URL and the existing session ID and timer are reassociated with the replacement tab.
- [ ] Close a protected tab repeatedly in quick succession. Verify the same session does not create duplicate recovery tabs.
- [ ] Stop the service worker during recovery creation and restart it. Verify startup reconciliation finds an existing replacement or resumes recovery without losing session data.
- [ ] Make replacement-tab creation fail, if feasible, and inspect the extension toolbar and stored session. Verify the session remains persisted as `recovery_failed` and the toolbar communicates the failure.
- [ ] Relaunch Chrome while a session is active. Verify eligible sessions are reconciled on startup and record any Chrome lifecycle limitation.

## Build and site-category coverage

- [ ] Install the unpacked extension from a clean extension state/profile and verify manifest-referenced icons, scripts, styles, and localization resources load without errors.
- [ ] Exercise representative static articles, multipage sites, single-page applications, forms, media pages, downloads, authentication pages, and PDFs/documents. Record support and limitations by category; verify unrelated resources and normal site behavior are not broadly disrupted.
- [ ] Review the README's permission descriptions against the manifest and actual API usage. Confirm host access behavior and document any remaining broad access.

## Run record

For each run, record:

- Date and time, Chrome version, operating system, and whether the extension was loaded from `dist/`.
- Outcome and notes for each checklist item, including reproduction details for failures.
- Relevant service worker and page console errors or warnings.
- Any site-specific limitations or cases that could not be performed.

This checklist covers representative browser behavior; it does not prove protection against every navigation, tab-close, browser shutdown, or extension-disable scenario. Chrome may delay alarms, so verify session state against persisted timestamps rather than requiring exact-to-the-second alarm delivery. Navigation protection is best effort: `webNavigation` observes committed document navigation and may revert it, but is not a universal pre-navigation cancellation mechanism.
