const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const context = {};
vm.runInNewContext(
  fs.readFileSync(
    path.join(__dirname, "..", "shared", "position-model.js"),
    "utf8",
  ),
  context,
);
const { toViewportPosition } = context.ViktorPositionModel;

test("keeps the selected position stable when viewport dimensions change", () => {
  const initial = toViewportPosition(
    { left: 720, top: 480 },
    54,
    54,
    1000,
    700,
  );
  const resized = toViewportPosition(
    { left: initial.left, top: initial.top },
    54,
    54,
    1080,
    760,
  );
  assert.deepEqual(
    { left: resized.left, top: resized.top },
    { left: 720, top: 480 },
  );
});

test("clamps position to viewport without producing negative right/bottom offsets", () => {
  const position = toViewportPosition(
    { left: 900, top: 900 },
    54,
    54,
    800,
    600,
  );
  assert.deepEqual(JSON.parse(JSON.stringify(position)), {
    left: 746,
    top: 546,
    right: 0,
    bottom: 0,
  });
});
