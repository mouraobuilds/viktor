const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { inflateRawSync } = require("node:zlib");
const test = require("node:test");

const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");
const { version } = require("../manifest.json");
const artifactName = `viktor-${version}`;
const unpacked = path.join(dist, artifactName);
const archive = path.join(dist, `${artifactName}.zip`);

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
    fs.readFileSync(path.join(unpacked, "manifest.json"), "utf8"),
  );
  const files = new Set(listFiles(unpacked).map((file) => file.toLowerCase()));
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

  assert.deepEqual(
    fs.readdirSync(dist).sort(),
    [`${artifactName}.zip`, artifactName].sort(),
  );

  assert.ok(!files.has("readme.md"));
  assert.ok(!files.has("package.json"));
  assert.ok(![...files].some((file) => file.startsWith("tests/")));
  assert.ok(![...files].some((file) => file.startsWith("docs/")));

  const zip = fs.readFileSync(archive);
  const endRecordOffset = zip.lastIndexOf(
    Buffer.from([0x50, 0x4b, 0x05, 0x06]),
  );
  assert.notEqual(endRecordOffset, -1, "missing ZIP end record");
  const entryCount = zip.readUInt16LE(endRecordOffset + 10);
  let centralOffset = zip.readUInt32LE(endRecordOffset + 16);
  const archiveFiles = new Set();

  for (let index = 0; index < entryCount; index++) {
    assert.equal(zip.readUInt32LE(centralOffset), 0x02014b50);
    const method = zip.readUInt16LE(centralOffset + 10);
    const compressedSize = zip.readUInt32LE(centralOffset + 20);
    const uncompressedSize = zip.readUInt32LE(centralOffset + 24);
    const nameLength = zip.readUInt16LE(centralOffset + 28);
    const extraLength = zip.readUInt16LE(centralOffset + 30);
    const commentLength = zip.readUInt16LE(centralOffset + 32);
    const localOffset = zip.readUInt32LE(centralOffset + 42);
    const name = zip
      .subarray(centralOffset + 46, centralOffset + 46 + nameLength)
      .toString("utf8");
    const localNameLength = zip.readUInt16LE(localOffset + 26);
    const localExtraLength = zip.readUInt16LE(localOffset + 28);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = zip.subarray(dataOffset, dataOffset + compressedSize);
    const contents =
      method === 8 ? inflateRawSync(compressed) : Buffer.from(compressed);

    assert.equal(method, 8, `unexpected compression method for ${name}`);
    assert.equal(contents.length, uncompressedSize);
    assert.deepEqual(contents, fs.readFileSync(path.join(unpacked, name)));
    archiveFiles.add(name.toLowerCase());
    centralOffset += 46 + nameLength + extraLength + commentLength;
  }

  assert.deepEqual([...archiveFiles].sort(), [...files].sort());
});

test("build includes every module imported by the service worker", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(unpacked, "manifest.json"), "utf8"),
  );
  const worker = fs.readFileSync(
    path.join(unpacked, manifest.background.service_worker),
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
      fs.existsSync(path.join(unpacked, dependency)),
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
