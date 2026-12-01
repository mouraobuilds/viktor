# Implementation Plan

## Overview

Resolve the M2 issues reported in real Chrome: restore mascot visibility on reload during an active session and prevent position shifts during session start, player fullscreen, browser fullscreen, and viewport resizing.

Viktor is a Manifest V3 extension using vanilla JavaScript/CSS and Node's built-in tests. The reported M2-02/M2-04 defects are recorded in `tests/chrome-acceptance.md`; preserve them as user-reported findings until retested in Chrome. The implementation now uses a viewport-position helper so resize events preserve the mascot's `left/top` anchor rather than recomputing a new anchor from altered viewport dimensions. Visibility remains local, except that an already-active persisted session causes the mascot to reappear on reload.

## Types

No session schema changes. Persisted session position remains `{ right: number, bottom: number }`. `ViktorPositionModel.toViewportPosition(position, width, height, viewportWidth, viewportHeight)` normalizes a viewport `left/top` anchor and returns clamped `left`, `top`, `right`, and `bottom` offsets. The helper handles negative/oversized viewport bounds and rounds coordinates to whole CSS pixels.

## Files

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\shared\position-model.js`: shared pure position/clamping helper loaded by the content script.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\manifest.json`: include the shared position helper before `content/floating.js`.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\content\floating.js`: restore visibility on active-session reload; preserve viewport anchor across resize/fullscreen; keep fullscreen visibility transitions; persist valid position only outside transient resize/fullscreen.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\position-model.test.js`: test clamping and stable viewport anchoring after dimension changes.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\chrome-acceptance.md`: preserve user findings, distinguish reported failures from validated outcomes, and record the new retest cases.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\docs\PRD.md`: require consulting local `chrome-extensions` and `modern-web-guidance` skills when appropriate.

No classes, new packages, or service-worker protocol changes are planned.

## Functions

- `toViewportPosition()` (`shared/position-model.js`): clamp a `left/top` anchor and return corresponding right/bottom offsets.
- `getPosition()` and `applyPosition()` (`content/floating.js`): translate between the persisted right/bottom representation and stable viewport anchor.
- `persistPosition()` (`content/floating.js`): skip saves during fullscreen and transient resize; otherwise persist current normalized position.
- `resize` handler (`content/floating.js`): clamp the preserved anchor to the new viewport without changing its relative placement due solely to viewport dimension changes.
- `fullscreenchange` handler (`content/floating.js`): hide while the document has a fullscreen element and restore visibility/position afterward.
- Initial `VIKTOR_GET_SESSION` handler (`content/floating.js`): restore session position and show the mascot if an active session exists; remain hidden when no session exists.

## Classes

None. The project uses plain functions and objects.

## Dependencies

No package dependencies. Use DOM APIs, existing Node.js built-in test tooling, and local skills under `.agents/skills/`.

## Testing

- Run `node --test tests/*.test.js`.
- Run `node --check` on each modified/new JavaScript file.
- Validate `manifest.json` and every referenced resource/icon.
- Run `git diff --check`.
- Real Chrome retest remains necessary for active-session reload visibility, position on session start, player fullscreen hide/restore, F11 transitions, resize behavior, and console errors. Keep M2-02/M2-04 marked as reported defects pending retest until user evidence is available.

## Implementation Order

1. Preserve and inspect the pre-existing acceptance-checklist edits.
2. Add and test the pure viewport position helper.
3. Load the helper through the manifest and integrate it with position save/restore and resize.
4. Restore mascot visibility and position when an active session is loaded.
5. Preserve position and prior visibility across player fullscreen; stabilize F11-induced viewport resizes.
6. Update acceptance documentation and PRD skill requirements.
7. Run automated validation and inspect the final diff.
8. Create small local commits; do not push.