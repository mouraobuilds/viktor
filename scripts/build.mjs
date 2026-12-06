import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { deflateRawSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const manifestPath = path.join(root, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const artifactName = `viktor-${manifest.version}`;
const unpackedOutput = path.join(output, artifactName);
const archiveOutput = path.join(output, `${artifactName}.zip`);
const files = new Set(["manifest.json"]);

function addFile(file) {
  if (typeof file === "string" && file && !file.includes("*"))
    files.add(file.replaceAll("\\", "/"));
}

function addGlob(pattern) {
  if (!pattern.includes("*")) {
    addFile(pattern);
    return;
  }

  const wildcard = pattern.indexOf("*");
  const directory = pattern.slice(0, pattern.lastIndexOf("/", wildcard));
  const matcher = new RegExp(
    `^${pattern
      .split("*")
      .map((part) => part.replace(/[|\\{}()[\]^$+?.]/g, "\\$&"))
      .join(".*")}$`,
    "i",
  );

  async function visit(relativeDirectory) {
    const absoluteDirectory = path.join(root, relativeDirectory);
    for (const entry of await readdir(absoluteDirectory, {
      withFileTypes: true,
    })) {
      const relativePath = [relativeDirectory, entry.name]
        .filter(Boolean)
        .join("/");
      if (entry.isDirectory()) await visit(relativePath);
      else if (matcher.test(relativePath)) addFile(relativePath);
    }
  }

  return visit(directory);
}

for (const icon of Object.values(manifest.action?.default_icon || {}))
  addFile(icon);
for (const icon of Object.values(manifest.icons || {})) addFile(icon);
for (const size of [16, 32, 48, 128]) addFile(`assets/icon${size}-locked.png`);
addFile(manifest.background?.service_worker);
for (const script of manifest.content_scripts || []) {
  for (const file of [...(script.js || []), ...(script.css || [])])
    addFile(file);
}

for (const resourceGroup of manifest.web_accessible_resources || []) {
  for (const resource of resourceGroup.resources || []) await addGlob(resource);
}

// Package all Chrome locale message catalogs, not only the manifest default.
for (const entry of await readdir(path.join(root, "_locales"), {
  withFileTypes: true,
})) {
  if (entry.isDirectory()) addFile(`_locales/${entry.name}/messages.json`);
}

// Include static relative imports recursively so module service workers remain runnable.
const pending = [...files].filter((file) => file.endsWith(".js"));
const scanned = new Set();
while (pending.length) {
  const source = pending.pop();
  if (scanned.has(source)) continue;
  scanned.add(source);
  const contents = await readFile(path.join(root, source), "utf8");
  for (const match of contents.matchAll(/\bimport\s*["']([^"']+)["']/g)) {
    const specifier = match[1];
    if (!specifier.startsWith(".")) continue;
    const dependency = path.posix.normalize(
      path.posix.join(path.posix.dirname(source), specifier),
    );
    addFile(dependency);
    if (dependency.endsWith(".js")) pending.push(dependency);
  }
}

await rm(output, { recursive: true, force: true });
for (const relativeFile of files) {
  const source = path.join(root, relativeFile);
  const destination = path.join(unpackedOutput, relativeFile);
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(source, destination);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const localHeaders = [];
const centralHeaders = [];
let archiveOffset = 0;

for (const relativeFile of [...files].sort()) {
  const name = Buffer.from(relativeFile.replaceAll("\\", "/"), "utf8");
  const contents = await readFile(path.join(unpackedOutput, relativeFile));
  const compressed = deflateRawSync(contents);
  const checksum = crc32(contents);
  const localHeader = Buffer.alloc(30);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt16LE(0x0800, 6);
  localHeader.writeUInt16LE(8, 8);
  localHeader.writeUInt32LE(checksum, 14);
  localHeader.writeUInt32LE(compressed.length, 18);
  localHeader.writeUInt32LE(contents.length, 22);
  localHeader.writeUInt16LE(name.length, 26);
  localHeaders.push(localHeader, name, compressed);

  const centralHeader = Buffer.alloc(46);
  centralHeader.writeUInt32LE(0x02014b50, 0);
  centralHeader.writeUInt16LE(20, 4);
  centralHeader.writeUInt16LE(20, 6);
  centralHeader.writeUInt16LE(0x0800, 8);
  centralHeader.writeUInt16LE(8, 10);
  centralHeader.writeUInt32LE(checksum, 16);
  centralHeader.writeUInt32LE(compressed.length, 20);
  centralHeader.writeUInt32LE(contents.length, 24);
  centralHeader.writeUInt16LE(name.length, 28);
  centralHeader.writeUInt32LE(archiveOffset, 42);
  centralHeaders.push(centralHeader, name);
  archiveOffset += localHeader.length + name.length + compressed.length;
}

const centralDirectory = Buffer.concat(centralHeaders);
const endRecord = Buffer.alloc(22);
endRecord.writeUInt32LE(0x06054b50, 0);
endRecord.writeUInt16LE(files.size, 8);
endRecord.writeUInt16LE(files.size, 10);
endRecord.writeUInt32LE(centralDirectory.length, 12);
endRecord.writeUInt32LE(archiveOffset, 16);
await writeFile(
  archiveOutput,
  Buffer.concat([...localHeaders, centralDirectory, endRecord]),
);

process.stdout.write(
  `Built unpacked extension in ${path.relative(root, unpackedOutput)} and archive in ${path.relative(root, archiveOutput)} (${files.size} files).\n`,
);
