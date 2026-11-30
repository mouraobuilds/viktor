# Implementation Plan

## Overview

Fix the floating Viktor UI so it preserves its chosen position through session start, supports reliable mouse click and drag, toggles visibility from the toolbar action, and hides during native page/player fullscreen.

Viktor is a Manifest V3 Chrome extension in plain JavaScript and CSS without a dependency/build manifest. The content script currently injects the mascot immediately, the start handler sends a fixed position, and toolbar clicks send `VIKTOR_TOGGLE`. Keep visibility local to the current injection (initially hidden), leave session state independent of hiding, and use the browser's native `fullscreenchange` event. Browser F11 fullscreen is explicitly out of scope.

## Types

No session schema change. Continue using `position: { right: number, bottom: number }`; keep mascot visibility and fullscreen state in content-script local variables only.

## Files

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\content\floating.js`: initial hidden state; toolbar toggle; position restore and current-position session start; reliable click/drag discrimination; native fullscreen hide/restore.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\content\floating.css`: hidden-state styling without changing stored coordinates; no pointer interception while hidden.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\chrome-acceptance.md`: accurate M2 outcomes and new visibility, position, click/drag, and fullscreen acceptance cases.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\implementation_plan.md`: this implementation scope and its validation record.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\`: add automated UI tests only if feasible with the existing Node built-in harness; no new framework.

No classes, dependencies, manifest permissions, or worker session messages are expected to change. Keep `service-worker.js` toolbar behavior as a per-current-tab `VIKTOR_TOGGLE` command.

## Functions

- `render()` (`content/floating.js`): reflect local visibility and fullscreen suppression along with the session state.
- `setPanel(open)` (`content/floating.js`): ensure opening implies visible, while hiding does not mutate/cancel session state.
- Start button handler (`content/floating.js`): submit `getPosition()` rather than fixed `{right:20,bottom:20}`.
- `VIKTOR_TOGGLE` runtime handler (`content/floating.js`): toggle visibility and restore session position or saved origin position when showing.
- Pointer/click handlers (`content/floating.js`): suppress only the synthetic click resulting from actual drag; retain ordinary mouse click activation.
- `fullscreenchange` listener (`content/floating.js`): hide while `document.fullscreenElement` is set and restore prior visibility when fullscreen exits.

## Classes

No classes are used or planned.

## Dependencies

No new packages. Use DOM fullscreen APIs and current Node.js test facilities.

## Testing

- Run the full `node --test tests/*.test.js` suite, `node --check` for modified JavaScript, manifest/resource validation, and `git diff --check`.
- Update the Chrome checklist; newly added browser cases remain **Not run** until actually exercised in Chrome.
- Manually test fresh injection hidden, toolbar show/hide (also during active session), mouse click versus drag, chosen position across session start/reload, player fullscreen hide/restore, keyboard/accessibility, and viewport bounds. F11 fullscreen is not a requirement.

## Implementation Order

1. Preserve pre-existing local changes and inspect the final diff.
2. Implement visibility state and toolbar toggle.
3. Fix current-position submission and position restoration.
4. Fix click-versus-drag behavior.
5. Add native player/page fullscreen suppression and restoration.
6. Update acceptance cases and add feasible automated coverage.
7. Run automated validation and review the diff.
8. Create one local Conventional Commit; do not push.
