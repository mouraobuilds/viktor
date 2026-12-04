# Implementation Plan

## M5 Recovery Implementation

The approved implementation slice fixes persisted-session reconciliation after worker/browser startup. `reconcileSessions()` recreates an eligible orphaned session at its last known URL, retains its stable `sessionId` and absolute `endsAt`, re-arms its timer alarm, adopts an unclaimed matching tab for an interrupted `recovery_pending` attempt, and persists/displays recovery failures through the toolbar badge and title.

Automated Node tests with mocked Chrome APIs cover these paths, including repeated startup. They do not establish Chrome's real profile-startup lifecycle behavior. M5-05 and other real-Chrome scenarios remain pending retest. Do not mark the milestone complete until those cases are run in Chrome.

## Deferred Work

The user-reported M2-02/M2-04 findings remain pending real-Chrome retest; this implementation does not change M2 UI behavior. M4 protection remains a separate milestone: the PRD specifies best-effort, layered protection, not guaranteed blocking of every navigation. Review per-surface risks and test representative page/navigation types before further M4 implementation or product claims.

## Files Changed

- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\background\service-worker.js`: reconcile orphaned sessions and interrupted recovery on startup; preserve timer state; surface recovery failure.
- `C:\Users\p3dr0\OneDrive\Documents\PROJETOS\extensions\viktor\tests\service-worker.test.js`: mock-based regression cases for startup recovery, duplicate avoidance, and failure reporting.

## Validation

- Run `node --test tests/*.test.js`.
- Run `node --check` on each modified JavaScript file.
- Validate `manifest.json` and every referenced resource/icon.
- Run `git diff --check`.
- Real Chrome retest remains necessary for startup restoration, interrupted recovery, and failure UI; keep M5-05 pending until user evidence is available.

## Implementation Order

1. Add focused failing M5 startup/recovery tests.
2. Implement the smallest service worker reconciliation change and verify focused tests.
3. Review M4 requirements and risk, without claiming universal navigation blocking.
4. Run full automated validation and inspect the final diff, preserving unrelated user edits.
