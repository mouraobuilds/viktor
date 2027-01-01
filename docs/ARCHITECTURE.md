# Architecture

This document describes the architecture implemented in the current Viktor repository. Visual rules are in [Visual Identity](VISUAL_IDENTITY.md); contribution and coding requirements are in [Contributing](../CONTRIBUTING.md) and [Code Standards](CODE_STANDARDS.md). The manifest and source describe current runtime behavior.

## 1. System overview

Viktor is a client-side Chrome extension using Manifest V3. Its main runtime pieces are:

1. **Manifest and toolbar action** ([`manifest.json`](../manifest.json)): declares the module service worker, content-script resources, supported URL patterns, permissions, and extension assets.
2. **Content script and floating interface** ([`content/floating.js`](../content/floating.js), [`content/floating.css`](../content/floating.css)): runs in supported HTTP/HTTPS pages, renders the mascot and panel, handles user interaction, and communicates with the worker.
3. **Background service worker** ([`background/service-worker.js`](../background/service-worker.js)): owns session transitions and Chrome lifecycle events, persists session state, schedules alarms, coordinates recovery, and updates the toolbar state.
4. **Shared domain helpers** ([`shared/`](../shared/)): provide session normalization/modeling, navigation decisions, position conversion, unlock validation, and UI catalog loading for the contexts that consume them.
5. **Local resources** ([`data/`](../data/), [`_locales/`](../_locales/), [`assets/`](../assets/)): provide interface translations, Chrome manifest translations, and state-specific icons.

The core feature has no backend. Session and preference state is stored locally through `chrome.storage.local`.

## 2. Runtime configuration and injection

- [`manifest.json`](../manifest.json) declares Manifest V3 and [`background/service-worker.js`](../background/service-worker.js) as a module service worker. On matching HTTP and HTTPS pages, Chrome loads [`content/floating.css`](../content/floating.css), then the shared classic scripts and [`content/floating.js`](../content/floating.js) at `document_idle`. The manifest also declares `storage`, `tabs`, `alarms`, `webNavigation`, and `scripting` permissions, plus broad HTTP/HTTPS host access for content-script injection and web-accessible UI resources.

There is no separate popup page in the current repository. The toolbar action sends `VIKTOR_TOGGLE` to the content script in the active supported tab; it toggles the floating UI's visibility and does not itself start a focus session. Chrome-restricted pages and other pages where injection is unavailable cannot host the content UI.

## 3. Runtime responsibilities

### 3.1 Content script and floating UI

[`content/floating.js`](../content/floating.js) creates the mascot button and adjacent panel inside a closed Shadow DOM root hosted by the page document, applies translations, and renders ready/locked state. The isolated root keeps interface markup and its rendered session/timer values outside page-script DOM access. It manages panel visibility, session controls, timer display, the delayed manual-unlock interaction, language selection, drag positioning, fullscreen/resize behavior, and user-facing notices. Page-level navigation listeners remain attached to the document so they can observe site interactions.

The content script sends typed `VIKTOR_*` messages through `chrome.runtime.sendMessage` and refreshes its view from worker responses or notifications. It uses the shared helpers for unlock eligibility, position conversion, and link/form navigation decisions. Page-level protection is installed in capture phase for supported same-tab link clicks, form submissions, and selected browser shortcuts. It deliberately preserves fragment/same-document actions, downloads, external protocols, modified clicks, and new browsing contexts where the policy allows them.

The injected UI is not the owner of authoritative session state. It may cache the current session for rendering, but it re-reads session state from the worker when initializing, opening the panel, or handling relevant worker messages.

### 3.2 Background service worker

The worker registers Chrome event listeners at top level. Message operations are serialized through a promise queue so session reads and writes and related transitions do not race within the worker instance. The worker:

- validates supported tabs and starts, reads, updates, unlocks, or finalizes sessions;
- sends state and lifecycle notifications to the associated tab;
- updates per-tab toolbar icons and recovery-failure badge/title state;
- creates and handles timer and unlock alarms;
- reconciles saved sessions at worker evaluation, browser startup, and extension installation;
- observes top-level committed navigations and attempts to restore a protected session's original URL;
- detects tab removal and attempts to re-open the last known protected URL; and
- manages system power requests: when a session is active (locked or unlock_pending) and the user has not disabled the "Keep computer awake" preference, the worker calls `chrome.power.requestKeepAwake("system")` to prevent system sleep; when the session ends, it calls `chrome.power.releaseKeepAwake()`. After a worker or browser restart, active sessions re-acquire the keep-alive request during reconciliation. The preference is stored in `chrome.storage.local` under the key `viktorKeepAwake` (default: `true`). This feature does not prevent a full computer shutdown, only sleep due to inactivity.

The queue is an in-process concurrency aid, not durable state. Persisted storage and absolute timestamps remain the basis for reconstruction after worker suspension or restart.

### 3.3 Shared scripts and module boundaries

The worker is an ES module and imports [`shared/session-model.js`](../shared/session-model.js) and [`shared/ui-catalog.js`](../shared/ui-catalog.js) using relative module specifiers. The content scripts are classic scripts, not ES modules; the manifest loads the shared files before [`content/floating.js`](../content/floating.js). Shared scripts expose their API as named `globalThis.Viktor*` objects so the intended contexts can consume them without bundling.

| File                                                            | Responsibility                                                                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [`shared/session-model.js`](../shared/session-model.js)         | Session storage key, persisted record normalization/migration, session creation, tab lookup, and remaining unlock delay. |
| [`shared/unlock-state.js`](../shared/unlock-state.js)           | Checks whether a worker response permits the current UI to offer unlock confirmation.                                    |
| [`shared/position-model.js`](../shared/position-model.js)       | Clamps and converts mascot coordinates to viewport-relative positions.                                                   |
| [`shared/navigation-policy.js`](../shared/navigation-policy.js) | Determines whether supported link/form actions leave the current web document.                                           |
| [`shared/ui-catalog.js`](../shared/ui-catalog.js)               | Locale registry/fallback, catalog loading, and localized message interpolation.                                          |

Keep shared logic independent of DOM and worker-only behavior where possible. When changing script loading or global exports, update the manifest, ESLint context globals, and tests that load these scripts.

## 4. Session state and persistence

Active sessions are stored together in `chrome.storage.local` under `viktorSessions`, keyed by stable `sessionId`. A session's `tabId` is an association that can be cleared and reassigned during recovery; it is not the session identity. Records include the protected URL (`originalUrl` and `lastKnownUrl`), mode/status, absolute timestamps, position, unlock timestamp, and recovery metadata.

The model normalizes stored records and migrates legacy tab-keyed entries when the worker reads them. Invalid or incomplete values are repaired conservatively; for example, a pending unlock without a valid request timestamp returns to the locked state. Timer duration is represented by `endsAt`, not an in-memory countdown. The default/minimum/maximum duration and unlock delay are enforced by the current model and worker.

Important invariants:

- A `sessionId` remains stable when a tab is replaced.
- A timer is expired when its persisted `endsAt` is at or before the current time, regardless of alarm delivery timing.
- Unlock confirmation is accepted by the worker only for a pending request whose persisted timestamp has satisfied the delay; UI countdown alone is not authorization.
- A closed tab may leave a session eligible for recovery rather than completing it.
- Recovery metadata makes an interrupted attempt detectable during later reconciliation and helps avoid duplicate replacement tabs.
- Closing the panel or switching tabs does not by itself terminate or pause a session.

The mascot's position is stored on the session while locked. Outside a session, position is stored per page origin under a `viktorPosition:<origin>` key. The selected UI locale is stored under `viktorUiLocale` and shared among open content-script instances through `chrome.storage.onChanged`.

## 5. Message and lifecycle flows

### Start and display

1. The user clicks the toolbar action; the worker sends `VIKTOR_TOGGLE` to the tab's content script.
2. The content script shows or hides its already-injected UI. It initializes the selected catalog and requests `VIKTOR_GET_SESSION` when it starts.
3. To start a session, the UI sends `VIKTOR_START` with the selected mode, duration, and position.
4. The worker validates the tab, creates and persists the session, creates a timer alarm when applicable, updates the icon, and responds with the session.

### Unlock and expiry

1. The UI sends `VIKTOR_REQUEST_UNLOCK`; the worker stores `unlock_pending` and `unlockRequestedAt`, then schedules an alarm for the deadline.
2. The UI displays the remaining delay derived from the worker response. At the deadline it re-queries the worker and only then enables confirmation.
3. `VIKTOR_UNLOCK` is independently validated by the worker before finalizing the session. Cancelling the pending flow restores `locked` state and clears its alarm.
4. Timer and unlock alarms trigger worker-side checks against stored timestamps. Startup reconciliation also recreates required alarms and finalizes expired sessions.

### Tab close and restart recovery

On `tabs.onRemoved`, the worker marks an eligible session `recovery_pending`, clears its tab association, records an attempt identifier and recovery URL, and attempts to create a replacement tab. Success re-associates the existing session; failure is persisted as `recovery_failed`. On worker evaluation, startup, or installation, reconciliation checks open tabs and saved records, resumes or completes interrupted recovery, and recreates timer/unlock alarms as required. This is best-effort browser lifecycle handling, not a guarantee that a closed tab or terminated browser can always be recovered.

## 6. Navigation protection and its limits

Protection is layered, but intentionally not described as universal:

1. The content script uses [`shared/navigation-policy.js`](../shared/navigation-policy.js) to intercept selected top-level, same-tab link and form actions before navigation.
2. `webNavigation.onCommitted` observes top-frame commits. For a protected session navigating away from its original URL, the worker records the observed URL and attempts to update the tab back to the original URL, then notifies the content script.

`webNavigation` observation occurs at commit and is not a general pre-navigation cancellation API. SPA/history changes, script-driven navigation, redirects, restricted pages, browser actions, external protocols, and other Chrome-specific cases may not be prevented or may behave differently. Tab removal is detected after the tab closes. The extension cannot prevent browser shutdown, process termination, or its own disablement/removal. Preserve normal page interaction and document tested limitations; do not add broad request blocking or claim stronger guarantees than the implementation provides.

## 7. Localization and interface resources

There are two separate localization mechanisms:

- [`data/en-US/ui.json`](../data/en-US/ui.json) and [`data/pt-BR/ui.json`](../data/pt-BR/ui.json) provide the floating interface catalog. [`shared/ui-catalog.js`](../shared/ui-catalog.js) maintains the supported locale registry, selects a supported saved or Chrome UI locale with English fallback, loads the catalog, and resolves keys/placeholders.
- [`_locales/en_US/messages.json`](../_locales/en_US/messages.json) and [`_locales/pt_BR/messages.json`](../_locales/pt_BR/messages.json) provide Chrome-managed manifest strings. Their underscore locale directory names follow Chrome's format and are intentionally distinct from the hyphenated `data/` locale names.

When adding a language, keep catalog keys and interpolation placeholders aligned, register it in the shared locale list, add its Chrome messages resource, and update locale-related tests and documentation. Static manifest strings use Chrome's `__MSG_...__` substitution.

The UI markup is created by the content script and styles are scoped using Viktor-specific identifiers in [`content/floating.css`](../content/floating.css) to reduce conflicts with host pages. Visual identity and accessibility details are specified in [Visual Identity](VISUAL_IDENTITY.md) and acceptance checks in [Chrome Acceptance Checklist](../tests/chrome-acceptance.md).

## 8. Repository map

```text
manifest.json               Extension entry points, permissions, and resources
background/
  service-worker.js          Session coordination and Chrome lifecycle handlers
content/
  floating.js                Injected mascot, panel, and page interactions
  floating.css               Scoped injected-interface styles
shared/
  session-model.js           Session schema/model and normalization
  unlock-state.js            UI unlock-readiness policy
  position-model.js          Viewport position conversion
  navigation-policy.js       Link/form navigation policy
  ui-catalog.js              Locale selection and UI message lookup
data/<locale>/ui.json        Floating UI catalogs (en-US, pt-BR)
_locales/<locale>/           Chrome manifest translations (en_US, pt_BR)
assets/                      Ready/locked SVG and toolbar PNG icons
scripts/build.mjs            Manifest-driven runtime package builder
tests/                       Node tests with Chrome API mocks
  chrome-acceptance.md        Manual real-Chrome validation checklist
docs/                        Product, visual, contribution, and engineering docs
```

There is currently no separate popup, options page, backend, or declarative network request ruleset in the implementation.

## 9. Build, testing, and architectural changes

`npm test` runs the CommonJS `node:test` suite under [`tests/`](../tests/). The test directory has its own [`package.json`](../tests/package.json) module scope, while the root package remains ES modules for extension code.

`npm run build` recreates `dist/` and includes the [`manifest.json`](../manifest.json) version in both artifact names: the unpacked extension is written to `dist/viktor-<version>/`, and its packed counterpart to `dist/viktor-<version>.zip` (for example, `dist/viktor-1.0.0/` and `dist/viktor-1.0.0.zip`). Both contain only runtime resources derived from the manifest: declared icons and content scripts/styles, web-accessible resources, locale message files, and static relative JavaScript imports required by the module service worker. Neither includes tests, docs, dependencies, development configuration, or repository metadata. `npm run clean` removes the generated `dist/` directory. Load the versioned unpacked directory (not the repository root or `dist/`) when validating the artifact.

The automated tests also verify that the unpacked output contains manifest-referenced resources, excludes development files, and matches the contents of the ZIP archive. Mocked APIs do not prove actual Chrome navigation, injection, alarm scheduling, or restart behavior; use the scenarios in [Chrome Acceptance Checklist](../tests/chrome-acceptance.md) for browser-dependent validation and distinguish user-reported results from independently run checks.

Before changing a boundary or persistent schema:

1. Identify all manifest script/resource declarations, consumers, message senders/listeners, storage readers/writers, and tests affected.
2. Preserve stable session identity and timestamp-based decisions, or document an explicit migration when changing the persisted schema.
3. Keep worker listeners registered synchronously at evaluation and account for worker suspension.
4. Update focused automated tests and relevant manual Chrome acceptance scenarios.
5. Update this document when component responsibilities, message flows, storage invariants, permissions, or limitations change.
