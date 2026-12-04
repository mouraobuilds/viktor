const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const context = {};
vm.runInNewContext(
  fs.readFileSync(
    path.join(__dirname, "..", "shared", "unlock-state.js"),
    "utf8",
  ),
  context,
);
const { canConfirmUnlock } = context.ViktorUnlockState;

test("does not show confirmation when there is no unlock request", () => {
  assert.equal(
    canConfirmUnlock(
      { sessionId: "session-a", status: "locked" },
      {
        session: { sessionId: "session-a", status: "locked" },
        unlockRemainingMs: 0,
      },
    ),
    false,
  );
});

test("does not trust stale ready signals for a different session", () => {
  assert.equal(
    canConfirmUnlock(
      { sessionId: "session-a", status: "unlock_pending" },
      {
        session: { sessionId: "session-b", status: "unlock_pending" },
        unlockRemainingMs: 0,
      },
    ),
    false,
  );
});

test("keeps confirmation disabled while persisted state or time is invalid/pending", () => {
  const session = { sessionId: "session-a", status: "unlock_pending" };
  assert.equal(
    canConfirmUnlock(session, {
      session: { ...session },
      unlockRemainingMs: 1,
    }),
    false,
  );
  assert.equal(
    canConfirmUnlock(session, {
      session: { ...session },
      unlockRemainingMs: Infinity,
    }),
    false,
  );
  assert.equal(canConfirmUnlock(session, null), false);
});

test("allows confirmation only for the same pending session after its deadline", () => {
  const session = { sessionId: "session-a", status: "unlock_pending" };
  assert.equal(
    canConfirmUnlock(session, {
      session: { ...session },
      unlockRemainingMs: 0,
    }),
    true,
  );
});
