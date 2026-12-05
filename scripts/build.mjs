import { cp, mkdir, readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const manifestPath = path.join(root, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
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
  const destination = path.join(output, relativeFile);
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(source, destination);
}

process.stdout.write(
  `Built extension in ${path.relative(root, output)} (${files.size} files).\n`,
);
