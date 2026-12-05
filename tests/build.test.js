const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");

function listFiles(directory, relativeTo = directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory()
      ? listFiles(fullPath, relativeTo)
      : [path.relative(relativeTo, fullPath).split(path.sep).join("/")];
  });
}

function globToRegExp(pattern) {
  return new RegExp(
    `^${pattern
      .split("*")
      .map((part) => part.replace(/[|\\{}()[\]^$+?.]/g, "\\$&"))
      .join(".*")}$`,
  );
}

test("build packages manifest runtime resources only", () => {
  execFileSync(process.execPath, ["scripts/build.mjs"], {
    cwd: root,
    stdio: "pipe",
  });

  const manifest = JSON.parse(
    fs.readFileSync(path.join(dist, "manifest.json"), "utf8"),
  );
  const files = new Set(listFiles(dist).map((file) => file.toLowerCase()));
  const requiredFiles = [
    manifest.background.service_worker,
    `_locales/${manifest.default_locale}/messages.json`,
    ...[16, 32, 48, 128].map((size) => `assets/icon${size}-locked.png`),
    ...Object.values(manifest.action?.default_icon || {}),
    ...Object.values(manifest.icons || {}),
    ...manifest.content_scripts.flatMap((script) => [
      ...(script.js || []),
      ...(script.css || []),
    ]),
  ];

  for (const resource of requiredFiles)
    assert.ok(
      files.has(resource.toLowerCase()),
      `missing runtime file: ${resource}`,
    );

  for (const entry of manifest.web_accessible_resources || []) {
    for (const pattern of entry.resources) {
      const matcher = globToRegExp(pattern.toLowerCase());
      assert.ok(
        [...files].some((file) => matcher.test(file)),
        `missing web-accessible resource: ${pattern}`,
      );
    }
  }

  const allowedTopLevel = new Set([
    "_locales",
    "assets",
    "background",
    "content",
    "data",
    "manifest.json",
    "shared",
  ]);
  for (const entry of fs.readdirSync(dist))
    assert.ok(allowedTopLevel.has(entry), `unexpected build output: ${entry}`);

  assert.ok(!files.has("readme.md"));
  assert.ok(!files.has("package.json"));
  assert.ok(![...files].some((file) => file.startsWith("tests/")));
  assert.ok(![...files].some((file) => file.startsWith("docs/")));
});

test("build includes every module imported by the service worker", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(dist, "manifest.json"), "utf8"),
  );
  const worker = fs.readFileSync(
    path.join(dist, manifest.background.service_worker),
    "utf8",
  );
  for (const [, specifier] of worker.matchAll(/\bimport\s*["']([^"']+)["']/g)) {
    const dependency = path.posix.normalize(
      path.posix.join(
        path.posix.dirname(manifest.background.service_worker),
        specifier,
      ),
    );
    assert.ok(
      fs.existsSync(path.join(dist, dependency)),
      `missing import: ${dependency}`,
    );
  }
});

test("clean removes generated extension output", () => {
  execFileSync(
    process.execPath,
    [
      "-e",
      'require("node:fs").rmSync("dist", { recursive: true, force: true })',
    ],
    { cwd: root, stdio: "pipe" },
  );
  assert.equal(fs.existsSync(dist), false);
});
