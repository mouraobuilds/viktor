# Viktor --- Product Requirements Document (PRD)

**Document version:** 1.0\
**Target release:** 0.1.0 MVP\
**Platform:** Google Chrome\
**Architecture:** Chrome Extensions Manifest V3\
**Initial UI language:** Brazilian Portuguese (`pt-BR`)

## 1. Product Overview

### 1.1 Product summary

Viktor is a Google Chrome extension that helps users stay committed to a
task by protecting the browser tab they choose to work in. The user
activates Viktor on a page, selects an indefinite or timed session, and
starts a focus lock.

While a session is active, Viktor attempts to prevent navigation away
from the protected page using browser-supported mechanisms. If a tab is
closed or Chrome restarts, Viktor attempts to recover the session when
technically possible.

Viktor makes impulsive or accidental exits harder; it does not take
absolute control of the browser or computer. The product must be
transparent about limitations and provide a deliberate emergency exit.

### 1.2 Mission

Help people remain focused on the task they chose by protecting the
browser page where they decided to work.

### 1.3 Positioning and value proposition

Viktor is a character-driven productivity tool. Its mascot represents
determination and commitment rather than acting as a generic lock icon.

**Core message:** "Choose your page. Make your commitment. Let Viktor
protect your focus."

### 1.4 Target audience

-   Students studying from online materials.
-   University students working with research papers and learning
    platforms.
-   Professionals using browser-based tools and documents.
-   Writers and researchers who need to remain on a specific page.
-   Anyone doing long browser tasks who wants fewer impulsive navigation
    exits.

## 2. Product Principles

1.  **Commitment:** the user deliberately chooses when to start a focus
    session.
2.  **Low friction:** starting a session should require very few
    interactions.
3.  **Strong, honest protection:** use the strongest reasonable
    browser-supported protections without promising impossible
    guarantees.
4.  **User agency:** provide a clear emergency exit and a deliberate
    manual unlock flow.
5.  **Non-disruptive behavior:** preserve normal interaction with the
    protected website wherever possible.
6.  **Privacy by default:** the basic product works locally without an
    account or remote service.
7.  **Character with restraint:** Viktor can be expressive, but must not
    shame or excessively interrupt the user.

## 3. Scope and Release Strategy

### 3.1 MVP goals

-   Recognizable Viktor mascot.
-   Toolbar action to activate Viktor on the current tab.
-   Floating mascot on supported web pages.
-   Compact panel that opens beside the mascot.
-   Indefinite and timed focus modes.
-   Ten-second deliberate manual-unlock flow.
-   Persistent session state.
-   Best-effort navigation protection.
-   Best-effort recovery after tab closure or browser restart.
-   Clear messages when protection is triggered or recovery is
    attempted.

### 3.2 Out of scope for MVP

-   Guaranteed prevention of closing Chrome or terminating its process.
-   Guaranteed prevention of extension disablement or removal.
-   Operating-system-level controls.
-   Account creation, cloud sync, or remote session storage.
-   Social features, leaderboards, or public productivity profiles.
-   Advanced analytics and achievements.
-   Browsers other than Chrome.
-   Blocking normal interaction with page content (typing, selecting
    text, scrolling, or using site controls).

### 3.3 Roadmap

**MVP / 0.1.x:** core UI, mascot, both focus modes, persistence, unlock
delay, initial navigation protection and recovery.

**Version 1.1:** improved navigation edge cases and recovery, mascot
position preferences, timer presets, local session history.

**Version 2.0:** focus statistics and goals, optional achievements, more
languages, themes, and evaluation of other browsers.

## 4. User Experience and Functional Requirements

### 4.1 Main user flow

1.  User opens a supported website in Chrome.
2.  User clicks Viktor's toolbar icon.
3.  Viktor injects or displays its floating mascot in the current tab,
    if injection is permitted.
4.  User clicks the mascot.
5.  A compact panel opens beside it.
6.  User selects **Indefinite** or **Timer** mode.
7.  For Timer mode, user selects a duration.
8.  User clicks **Lock page**.
9.  Viktor changes to its locked visual state and starts protecting the
    tab.
10. User continues using the website while navigation away is restricted
    where technically possible.
11. The session ends when the timer reaches zero or the user completes
    manual unlock.

**Important:** clicking the toolbar icon only activates/displays Viktor
on the current tab. It must not automatically lock the page.

### 4.2 Mascot activation and persistence

-   The mascot is injected into the current tab after the toolbar action
    is clicked.
-   It remains visible when the panel is closed.
-   It should reappear after same-tab navigation when the destination
    allows content-script injection.
-   It should retain its position across supported same-tab navigations.
-   It should be draggable.
-   Default position: near the bottom-right corner, with safe viewport
    spacing.
-   Position should be stored per tab/session where practical.
-   On restricted Chrome pages or pages that disallow injection, Viktor
    must explain that the page is unsupported.

### 4.3 Floating panel

Before locking, provide: - Viktor branding and current state. -
Indefinite mode selection. - Timer mode selection. - Duration selection
when Timer mode is active. - **Lock page** action.

During a locked session, provide: - Locked status. - Mode information. -
Remaining time for Timer mode. - **Request unlock** action. -
Explanation of the ten-second delay.

Closing the panel must not end or pause a session.

### 4.4 Indefinite mode

-   No end time or countdown.
-   Session remains active until manually unlocked or handled through a
    documented exception/recovery path.
-   Reloading the page must not reset the session.
-   Switching tabs must not pause the session.
-   Same-tab navigation should be blocked or reverted where supported.
-   Closing the tab triggers best-effort recovery.
-   Restarting Chrome triggers best-effort restoration.

### 4.5 Timer mode

Suggested presets: 5, 25 (Pomodoro), 45, 60, and 90 minutes, plus a
custom duration. Suggested initial maximum: 12 hours; this is a product
default, not a browser limitation.

Requirements: - Timer starts when **Lock page** is activated. -
Switching tabs does not pause it. - Reloading does not reset it. -
Closing the tab does not intentionally cancel the session. - Timer uses
a persisted absolute end timestamp (`endsAt`), not an in-memory
decrementing counter. - At `endsAt`, Viktor ends the lock
automatically. - If Chrome or the service worker restarts after
`endsAt`, the session is finalized rather than resumed as active. -
Remaining time is derived from the current time and `endsAt`.

### 4.6 Manual unlock flow

1.  User opens the locked Viktor panel.
2.  User clicks **Request unlock**.
3.  Viktor displays a confirmation state and starts a ten-second wait.
4.  Final confirmation remains disabled during the wait.
5.  After ten seconds, user can confirm unlocking.
6.  Confirming ends the lock and returns Viktor to its ready state.

Additional rules: - Closing the panel or cancelling the request cancels
the pending unlock request. - Cancelling does not end the session. - Ten
seconds is the initial default and should be stored as an internal
setting. - The UI must not be deceptive or make the emergency exit
impossible.

### 4.7 Reaction to attempted exits

When Viktor detects a supported attempt to leave: - Prevent or revert
the action where technically possible. - Show a subtle mascot
reaction. - Display a short, personalized message. - Keep the message
firm but respectful.

Suggested messages: - "Hey! This page is protected. Ready to leave?" -
"Not so fast. You chose to focus on this page." - "Your focus session is
still active. Keep going?"

Avoid repeated disruptive popups; use a brief in-page message with
throttling.

### 4.8 Session completion

When a timer reaches zero: - End the lock. - Restore the ready
appearance. - Show a small completion notification. - Do not interrupt
with a large modal.

Suggested message: "Mission accomplished! You stayed focused for 45
minutes."

### 4.9 Tab closure and recovery

Selected behavior: **attempt automatic recovery and notify the user**.

Requirements: - Persist enough data to recover independently of the
original tab ID. - Detect tab removal when the extension is running. -
Attempt to create a replacement tab at the protected URL. - Reassociate
the new tab with the existing session. - Preserve mode and timer end
timestamp. - Notify the user that recovery is being attempted or has
completed. - Avoid duplicate recovery tabs. - Use a recovery marker or
equivalent idempotency mechanism. - On browser restart, inspect
persisted sessions and attempt restoration when Chrome is ready. -
Expired timer sessions must not be restored as locked. - If recovery is
impossible, report that honestly.

Recovery cannot be guaranteed if the extension is disabled or removed,
Chrome cannot start the extension, or the browser/process is terminated
in a way that prevents extension execution.

## 5. Visual Identity and Brand System

### 5.1 Mascot

Viktor is represented by only the **head of a small square robot**, with
no body.

Design: - Predominantly black square head. - Angry/determined
expression. - Geometric eyes and a small expressive mouth. - White
facial details in the ready state. - Red facial details in the locked
state. - Recognizable silhouette at small sizes. - Minimal detail to
avoid visual noise.

The expression communicates determination, not hostility toward the
user.

### 5.2 Visual states

  ------------------------------------------------------------------------
  State                   Appearance               Meaning
  ----------------------- ------------------------ -----------------------
  Ready / prepared        Black head, white facial Available to start a
                          details                  session

  Locked                  Black head, red facial   Protection is active
                          details                  

  Exit attempt            Red reaction or subtle   Viktor detected an
                          animation                attempted exit

  Unlock pending          Subtle                   User requested an
                          countdown/confirmation   unlock
                          treatment                

  Completed               Return to white facial   Session ended
                          details                  
  ------------------------------------------------------------------------

Do not rely on color alone; provide accessible status labels.

### 5.3 Interface direction

-   Dark, minimal, modern, geometric.
-   Black and charcoal surfaces.
-   White text and facial details.
-   Red as the primary locked-state accent.
-   High contrast and readable typography.
-   Compact panels and short animations.
-   Avoid visual clutter and large overlays.

### 5.4 Accessibility

-   Maintain readable contrast.
-   Provide text labels for state changes.
-   Do not communicate status only through color.
-   Give controls clear accessible names.
-   Support keyboard access to extension controls where practical.
-   Respect reduced-motion preferences.

## 6. Technical Architecture

### 6.1 Platform and stack

-   Google Chrome.
-   Chrome Extensions Manifest V3.
-   JavaScript, HTML, and CSS initially.
-   No backend required for core functionality.

### 6.2 Components

**Manifest:** declares extension metadata, permissions, toolbar action,
service worker, and content-script configuration.

**Toolbar popup:** extension-level entry points and settings. Toolbar
click activates Viktor on the current supported tab; it does not
automatically lock.

**Content script / floating UI:** mascot, adjacent panel, drag position,
reactions, messages, and extension messaging.

**Background service worker:** session lifecycle, tab events, timer
alarms, recovery coordination, and state reconstruction.

**Navigation protection:** browser-supported navigation and
request-control mechanisms, carefully scoped to protected sessions.

**Storage:** persistent session state and preferences; it is the source
of truth, not in-memory variables.

### 6.3 Candidate Chrome APIs

Use only APIs required by implemented features. Verify current Chrome
documentation and permission requirements during implementation.

-   `chrome.storage` --- persistent settings and sessions.
-   `chrome.alarms` --- timer and recovery scheduling.
-   `chrome.tabs` --- tab lookup, creation, update, and removal events.
-   `chrome.scripting` --- programmatic injection where permitted.
-   `chrome.webNavigation` --- navigation event observation.
-   `chrome.declarativeNetRequest` --- carefully scoped request rules
    where suitable.
-   `chrome.runtime` --- messaging and lifecycle events.
-   `chrome.action` --- toolbar action and icon state.
-   `chrome.notifications` --- notifications, if needed.

### 6.4 Manifest V3 constraints

-   The background service worker may be terminated while idle. Never
    rely on in-memory state as the only session record.
-   Persist state and reconstruct it when the service worker starts.
-   Use absolute timestamps for timers.
-   Verify API permissions, lifecycle rules, and restrictions before
    implementation.
-   Content scripts cannot be injected into all pages. Restricted pages
    such as `chrome://` pages and some Chrome Web Store pages are not
    normal injection targets.
-   `chrome.webNavigation` reports navigation events; it is not a
    universal cancellation API.
-   `chrome.tabs.onRemoved` detects a tab after it has been removed; it
    cannot prevent closing.
-   `beforeunload` and similar page mechanisms are not reliable
    guarantees.
-   `declarativeNetRequest` has scope and capability constraints. Do not
    assume it can cancel every navigation or distinguish every browser
    navigation scenario.
-   Users can disable or uninstall the extension, close Chrome,
    terminate the browser process, or use external mechanisms. Viktor
    cannot prevent these actions.

### 6.5 Suggested project structure

``` text
viktor/
├── manifest.json
├── assets/
│   ├── icon-ready.svg
│   ├── icon-locked.svg
│   ├── icon16-ready.png
│   ├── icon32-ready.png
│   ├── icon48-ready.png
│   ├── icon128-ready.png
│   ├── icon16-locked.png
│   ├── icon32-locked.png
│   ├── icon48-locked.png
│   └── icon128-locked.png
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── floating/
│   ├── floating.html
│   ├── floating.css
│   └── floating.js
├── background/
│   └── service-worker.js
├── scripts/
│   ├── page-guard.js
│   ├── navigation-guard.js
│   └── session-recovery.js
├── storage/
│   └── session-manager.js
├── shared/
│   ├── constants.js
│   └── messages.js
├── tests/
└── README.md
```

This is a suggested organization, not a requirement to create every file
before validating the architecture. Prefer a small, testable
implementation over premature abstraction.

## 7. Session Data Model

### 7.1 Session record

  -----------------------------------------------------------------------
  Field                   Type                    Description
  ----------------------- ----------------------- -----------------------
  `sessionId`             string                  Stable unique session
                                                  identifier

  `tabId`                 number or null          Current associated tab
                                                  ID

  `originalUrl`           string                  URL selected for
                                                  protection

  `mode`                  enum                    `indefinite` or `timer`

  `status`                enum                    `prepared`, `locked`,
                                                  `unlock_pending`,
                                                  `completed`,
                                                  `recovery_pending`,
                                                  `recovery_failed`

  `startedAt`             number                  Start timestamp in
                                                  epoch milliseconds

  `endsAt`                number or null          Timer end timestamp;
                                                  null for indefinite

  `recoveryEnabled`       boolean                 Whether recovery is
                                                  enabled

  `position`              object                  Mascot position,
                                                  preferably
                                                  viewport-relative

  `unlockRequestedAt`     number or null          Timestamp when unlock
                                                  wait began

  `lastKnownUrl`          string                  Most recently known
                                                  protected URL

  `recoveryAttemptId`     string or null          Idempotency key for a
                                                  recovery attempt
  -----------------------------------------------------------------------

### 7.2 Session invariants

-   `sessionId`, not `tabId`, is the stable session identity.
-   A closed tab does not automatically mean the session completed.
-   Timer state is derived from `endsAt`.
-   A timer session with `endsAt <= now` is completed during startup
    reconciliation.
-   Closing the panel does not change session status.
-   Switching tabs does not pause a timer.
-   Recovery must not create multiple replacement tabs for one session.
-   A service-worker restart must not silently complete a locked
    session.

### 7.3 Storage

Use `chrome.storage.local` initially unless a specific requirement
justifies another storage area.

Store active sessions, preferences, recovery metadata, and optional
local history. Do not store page contents, form values, passwords, or
unrelated browsing history.

## 8. Protection Model

### 8.1 Definition of "lock"

Viktor protects the user's ability to navigate away from the selected
page. It does not disable normal interaction with the website.

**Allowed while locked:** - Typing and editing page content. - Selecting
and copying text. - Scrolling. - Clicking in-page controls. - Using
menus, calculators, media controls, and other site features that do not
leave the protected page.

**Restricted or intercepted where possible:** - Links that navigate the
current tab to another URL. - Common browser navigation shortcuts, where
interception is possible. - Page actions that attempt to navigate the
current tab. - Other navigation paths supported by selected browser
APIs.

### 8.2 Layered protection

**Layer 1 --- Page-level behavior** - Observe and intercept supported
in-page navigation attempts. - Handle links and form submissions
carefully. - Preserve same-page anchors and legitimate single-page
application behavior unless they leave the protected page. - Show a
brief, throttled reaction message.

**Layer 2 --- Browser-level observation and rules** - Observe navigation
events for the protected tab. - Evaluate whether scoped
`declarativeNetRequest` rules can safely prevent relevant requests. -
Restrict rules to the protected tab/session when the API supports the
required scoping. - Do not claim universal navigation prevention.

**Layer 3 --- Tab-close recovery** - Observe tab removal. - Attempt to
recreate the protected URL. - Reassociate the new tab with the existing
session. - Notify the user.

**Layer 4 --- Browser restart recovery** - Reconcile persisted sessions
on service-worker/browser startup where supported. - Restore unexpired
sessions. - Finalize expired timer sessions. - Notify the user of
recovery results where possible.

### 8.3 Emergency exit

Viktor must provide a deliberate manual unlock flow. It must not trap
users or claim that no exit is possible. Document any emergency exit
behavior in help/settings. The ten-second delay applies to the normal
manual unlock flow, not actions outside the extension's control.

### 8.4 Site compatibility

Test sites using SPA routing, client-side history, redirects, forms,
authentication, embedded frames, downloads, external protocols, and
document/media viewers. Do not apply broad rules that block all requests
from a protected tab. Preserve legitimate resources and same-document
interactions.

## 9. Permissions and Privacy

### 9.1 Permission approach

Request only permissions needed by implemented features. Candidate
permissions: - `storage` - `alarms` - `tabs` - `scripting` -
`webNavigation` - `declarativeNetRequest` - Host permissions or optional
host permissions, depending on injection/protection design.

Do not automatically request broad access to every website if narrower
or optional host permissions are sufficient. Explain each permission in
the README and user-facing copy.

### 9.2 Privacy principles

-   No account required for core functionality.
-   No remote server required for core sessions.
-   Session data stays local by default.
-   Do not collect page contents, passwords, form contents, or unrelated
    browsing history.
-   Do not sell or share user data.
-   Future analytics must be optional, transparent, and separately
    specified.

## 10. Notifications and Product Copy

Use concise, respectful language.

  -----------------------------------------------------------------------
  Situation                           Suggested message
  ----------------------------------- -----------------------------------
  Ready                               "Viktor is ready to protect your
                                      focus."

  Lock started                        "Page protected. Stay focused."

  Exit attempt                        "Hey! This page is protected. You
                                      chose to focus here."

  Unlock pending                      "Unlock requested. You can confirm
                                      in a few seconds."

  Session completed                   "Mission accomplished! Your focus
                                      session is complete."

  Recovery started                    "This tab was closed. Viktor is
                                      trying to restore your session."

  Recovery succeeded                  "Your focus session has been
                                      restored."

  Recovery failed                     "Viktor couldn't restore this tab.
                                      Your session information was
                                      preserved where possible."

  Unsupported page                    "Viktor can't protect this Chrome
                                      page."
  -----------------------------------------------------------------------

Avoid guilt-based language, threats, or messages implying the user has
lost control of their computer.

## 11. Settings

Initial defaults:

  Setting                   Default
  ------------------------- -----------------------------------------------
  UI language               Brazilian Portuguese (`pt-BR`)
  Manual unlock delay       10 seconds
  Mascot default position   Bottom-right
  Mascot draggable          Enabled
  Show timer while locked   Enabled
  Completion notification   Enabled
  Session recovery          Enabled
  Animations                Enabled, respecting reduced-motion preference
  Default timer preset      25 minutes

Keep MVP settings minimal. Do not expose settings that have no
implemented behavior.

## 12. Acceptance Criteria and Test Plan

The MVP is not complete until these scenarios have been tested in
Chrome.

  -----------------------------------------------------------------------
  Scenario                            Expected result
  ----------------------------------- -----------------------------------
  Install unpacked extension          Loads without manifest errors

  Click toolbar action on supported   Mascot appears
  page                                

  Click mascot                        Compact panel opens beside it

  Close panel                         Mascot remains; session unchanged

  Start indefinite mode               Locked session has no end timestamp

  Start timer mode                    Correct `endsAt` is stored

  Switch browser tabs                 Timer continues

  Reload protected page               Session is restored

  Navigate within same page           Normal in-page interactions
                                      continue

  Attempt same-tab navigation         Prevented or recovered where
                                      supported

  Trigger exit attempt                Mascot reacts and message appears

  Request manual unlock               Ten-second delay begins

  Confirm before ten seconds          Confirmation remains disabled

  Cancel unlock request               Session remains locked

  Confirm after ten seconds           Session unlocks

  Timer reaches zero                  Session unlocks automatically

  Close locked tab                    Recovery is attempted and user
                                      notified

  Recovery creates new tab            Existing session is reassociated;
                                      no duplicate tab

  Restart Chrome                      Unexpired sessions are reconciled;
                                      restoration attempted

  Restart after timer expiration      Expired session is finalized

  Open restricted Chrome page         Unsupported-page feedback appears

  Open multiple protected tabs        Sessions remain independent

  Disable extension or terminate      No claim that protection/recovery
  Chrome                              is guaranteed
  -----------------------------------------------------------------------

### 12.1 Test website categories

-   Static article page.
-   Multi-page documentation site.
-   Single-page application.
-   Page with forms.
-   Page with embedded media.
-   Page with downloads.
-   Page with authentication.
-   Long document or PDF viewer, where supported.
-   Restricted Chrome pages, to verify graceful failure.

### 12.2 Quality requirements

-   No uncaught errors during normal start, lock, unlock, or recovery.
-   No duplicate mascot or panel after reload.
-   No duplicate recovery tabs for one session.
-   No timer drift caused by inactive tabs or service-worker suspension.
-   No broad request blocking that breaks unrelated resources.
-   Clear state recovery after service-worker restart.
-   Accessible controls and readable status messages.

## 13. Development Milestones

### Milestone 1 --- Project foundation

-   Create Manifest V3 structure.
-   Add toolbar action.
-   Establish messaging between popup, content script, and service
    worker.
-   Add local storage abstraction.
-   Load unpacked extension in Chrome.

### Milestone 2 --- Brand and interface

-   Create official mascot assets for ready and locked states.
-   Implement floating mascot.
-   Implement draggable positioning.
-   Implement adjacent panel.
-   Implement responsive and accessible states.

### Milestone 3 --- Session engine

-   Implement session data model.
-   Implement indefinite mode.
-   Implement timer mode using `endsAt`.
-   Implement manual unlock delay.
-   Implement completion behavior.
-   Add state reconciliation after service-worker restart.

### Milestone 4 --- Protection

-   Implement page-level navigation handling.
-   Evaluate browser-level protection mechanisms.
-   Preserve normal page interactions.
-   Implement throttled exit reactions.
-   Document unsupported scenarios.

### Milestone 5 --- Recovery

-   Implement tab-close detection.
-   Implement idempotent tab recreation.
-   Implement session reassociation.
-   Implement browser-startup reconciliation.
-   Add recovery notifications and failure states.

### Milestone 6 --- Validation

-   Run acceptance tests.
-   Test representative site categories.
-   Fix compatibility and lifecycle bugs.
-   Review permissions and privacy.
-   Prepare release notes and installation instructions.

## 14. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                    Impact                  Mitigation
  ----------------------- ----------------------- -----------------------
  Chrome has no API to    Tab can close           Best-effort recovery
  prevent every tab close                         

  Service worker can be   In-memory state can be  Persist state and
  suspended               lost                    reconcile on startup

  Some pages prohibit     Mascot cannot appear    Detect and explain
  script injection                                unsupported pages

  Navigation APIs do not  Some exits may not be   Layered protection and
  universally cancel      intercepted             honest claims
  navigation                                      

  Broad network rules     Website functionality   Narrow rules, careful
  break site resources    fails                   testing

  SPA routing is complex  False positives or      Test history and
                          missed exits            same-document
                                                  navigation

  Browser or extension is Recovery may not run    Explain limits;
  disabled                                        preserve data where
                                                  possible

  Mascot overlays         Poor usability          Draggable position and
  important controls                              compact UI
  -----------------------------------------------------------------------

## 15. Product Success Metrics

Prioritize reliability and usability over engagement metrics.

Suggested local, privacy-preserving metrics: - Successful session
starts. - Sessions completed by timer. - Sessions completed by manual
unlock. - Recovery attempts and outcomes. - Navigation protection
outcomes in supported scenarios. - UI errors and failed state
transitions.

Do not send these metrics remotely by default. They can initially be
used for local diagnostics or manual testing.

Potential future metrics, only with appropriate consent: - Average
completed session duration. - Weekly focus time. - Session completion
rate. - User-reported usefulness.

## 16. Instructions for Cline and AI Coding Agents

This PRD is the product-level source of truth.

Before implementing a feature: 1. Read this document fully. 2. Inspect
the existing repository and preserve working code. 3. Consult both local
skills at `.agents/skills/chrome-extensions/SKILL.md` and
`.agents/skills/modern-web-guidance/SKILL.md`; for UI, CSS, accessibility,
or client-side JavaScript work, run the Modern Web Guidance search and
retrieve its relevant guide(s) before implementation. 4. Check current
official Chrome documentation. 5. Verify API availability, permissions,
and Manifest V3 lifecycle behavior
before relying on an API. 6. Do not invent Chrome APIs or assume an
event can cancel an operation. 7. Implement one milestone at a time. 8.
Keep the extension runnable after each milestone. 9. Add tests or a
reproducible manual test plan for behavior changes. 10. Update the README
when installation, permissions, or behavior changes. 11. Report
limitations explicitly rather than claiming unsupported guarantees.

### Engineering rules

-   Use `sessionId` as stable identity; never use `tabId` as session
    identity.
-   Persist state before relying on it across service-worker suspension.
-   Use `endsAt` for timer calculations.
-   Make recovery idempotent.
-   Avoid broad `declarativeNetRequest` rules that block all requests
    from a tab.
-   Do not block normal interaction with the protected page.
-   Do not use deceptive or coercive UI.
-   Keep permissions minimal and explain each permission.
-   Handle restricted pages gracefully.
-   Keep UI in Brazilian Portuguese initially, while code identifiers
    and this PRD remain in English.
-   Prefer small modules with clear responsibilities over premature
    abstraction.

### Definition of done for each milestone

A milestone is done only when its behavior is implemented, the extension
still loads in Chrome, relevant acceptance scenarios pass, errors and
unsupported cases are handled, documentation is updated, and no
unsupported product claims are introduced.

## 17. Open Technical Questions

Resolve these through small Chrome experiments before finalizing the
protection implementation:

1.  Which Chrome-supported mechanism can reliably intercept relevant
    top-level navigation types for a specific protected tab?
2.  Can `declarativeNetRequest` rules be scoped narrowly enough to a
    protected tab without blocking required resources?
3.  How should the extension distinguish a genuine exit from
    same-document navigation and SPA route changes?
4.  What recovery behavior is reliable across normal tab closure, Chrome
    restart, crash recovery, and service-worker restart?
5.  Which permissions can be optional, and how should they be requested
    only when needed?
6.  How should the extension handle a protected page that redirects
    during authentication or a legitimate workflow?

Do not claim these questions are solved until validated in Chrome.

## 18. Final Product Definition

Viktor is a Chrome focus-lock extension built around a small, expressive
square robot head. The user activates Viktor on a page, chooses an
indefinite or timed session, and starts a deliberate focus commitment.

Viktor keeps the mascot visible, uses white facial details when ready
and red details while locked, opens a compact panel beside the mascot,
reacts respectfully to supported exit attempts, and attempts to recover
a closed protected tab.

The product protects navigation as strongly as Chrome allows while
preserving normal use of the website and maintaining a transparent
emergency exit.

**Viktor does not work in place of the user. Viktor protects the space
where the user has chosen to work.**
